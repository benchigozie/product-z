import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Temporal as TemporalRuntime } from '@js-temporal/polyfill';
import type { Temporal } from '@js-temporal/polyfill';

import { ListingRepository } from './listing.repository.js';
import { MatchSuggestionService } from '../match/match-suggestion.service.js';
import type { CreateListingDto } from './dto/create-listing.dto.js';
import type { UpdateListingDto } from './dto/update-listing.dto.js';
import type { BrowseListingsDto } from './dto/browse-listings.dto.js';
import type { ListingBrowseResult } from './types/listing-result.type.js';
import type {
  ListingDetail,
  ListingRow,
  ListingStatus,
} from './types/listing-result.type.js';
import { PropertyRepository } from '../property/property.repository.js';

@Injectable()
export class ListingService {
  private readonly logger = new Logger(ListingService.name);

  constructor(
    private readonly repo: ListingRepository,
    private readonly matchSuggestionService: MatchSuggestionService,
    private readonly propertyRepo: PropertyRepository,

  ) {}

  async searchProperties(params: { stateId: string; q: string }) {
    const rows = await this.repo.searchProperties(params);
    return rows.map((p) => ({
      id: p.id,
      name: p.name,
      propertyType: p.propertyType,
      address: p.address,
      street: p.street,
      houseNumber: p.houseNumber,
      unitIdentifier: p.unitIdentifier,
      landmark: p.landmark,
      isProvisional: p.isProvisional,
      displayLocation: this.displayLocationOf(p),
    }));
  }

  async create(userId: string, dto: CreateListingDto): Promise<ListingDetail> {
    const propertyId = await this.resolveProperty(userId, dto);

    const expiresAt = dto.expiresInDays
      ? (TemporalRuntime.Now.instant().add({
          hours: dto.expiresInDays * 24,
        }) as Temporal.Instant)
      : null;

    const listing = await this.repo.createListing({
      propertyId,
      createdByUserId: userId,
      kind: dto.kind,
      title: dto.title,
      description: dto.description,
      displayLocation: dto.displayLocation,
      bedrooms: dto.bedrooms,
      bathrooms: dto.bathrooms,
      sizeSqm: dto.sizeSqm,
      features: dto.features ?? null,
      expiresAt: expiresAt ?? undefined,
    });

    await this.repo.createPrice({
      listingId: listing.id,
      amount: dto.price.amountNaira,
      currency: dto.price.currency,
      period: dto.price.period,
      years: dto.price.years,
    });

    if (dto.fees && dto.fees.length > 0) {
      await this.repo.createFees(
        dto.fees.map((f) => ({
          listingId: listing.id,
          type: f.type,
          amount: f.amountNaira,
          currency: f.currency,
          notes: f.notes,
        })),
      );
    }

    if (dto.mediaIds && dto.mediaIds.length > 0) {
      await this.repo.attachMedia({
        listingId: listing.id,
        mediaIds: dto.mediaIds,
      });
    }

    void this.matchSuggestionService
      .generateForProperty(propertyId)
      .catch((err) => {
        this.logger.error(
          `match.generateForProperty failed for property ${propertyId}`,
          err instanceof Error ? err.stack : String(err),
        );
      });

    return this.getById(listing.id);
  }

  private async resolveProperty(
    userId: string,
    dto: CreateListingDto,
  ): Promise<string> {
    if (dto.propertyId) {
      const property = await this.repo.findPropertyById(dto.propertyId);
      if (!property) throw new NotFoundException('Property not found');
      if (property.mergedIntoId) {
        throw new BadRequestException(
          'Property has been merged into another; use the target property.',
        );
      }
      return property.id;
    }
  
    if (!dto.propertyType || !dto.countryId || !dto.stateId || !dto.address) {
      throw new BadRequestException(
        'When creating a new property, propertyType, countryId, stateId, and address are required.',
      );
    }
  
    // Fast dedup: if a property with the same address + unit + type exists, reuse it
    const existing = await this.propertyRepo.findExactMatch({
      stateId: dto.stateId,
      address: dto.address,
      unitIdentifier: dto.unitIdentifier,
      propertyType: dto.propertyType,
    });
  
    if (existing) {
      const existingRelationship = await this.repo.findUserRelationship(
        userId,
        existing.id,
      );
      if (!existingRelationship) {
        const relationshipType = dto.relationshipType ?? 'AGENT';
        const rel = await this.repo.createRelationship({
          userId,
          propertyId: existing.id,
          relationshipType,
        });
        await this.repo.createRelationshipVerification({
          relationshipId: rel.id,
          status: 'PENDING',
        });
      }
      return existing.id;
    }
  
    // No match — create new property + relationship
    const created = await this.repo.createProvisionalProperty({
      propertyType: dto.propertyType,
      countryId: dto.countryId,
      stateId: dto.stateId,
      placeId: dto.placeId,
      address: dto.address,
      street: dto.street,
      houseNumber: dto.houseNumber,
      unitIdentifier: dto.unitIdentifier,
      landmark: dto.landmark,
      latitude: dto.latitude,
      longitude: dto.longitude,
      bedrooms: dto.bedrooms,
      bathrooms: dto.bathrooms,
      sizeSqm: dto.sizeSqm,
      createdByUserId: userId,
    });
  
    const relationshipType = dto.relationshipType ?? 'AGENT';
    const rel = await this.repo.createRelationship({
      userId,
      propertyId: created.id,
      relationshipType,
    });
    await this.repo.createRelationshipVerification({
      relationshipId: rel.id,
      status: 'PENDING',
    });
  
    return created.id;
  }

  // ---------- Read ----------
  
  // Updated to include Intelligence, Observations, and Verification
  async getById(id: string): Promise<ListingDetail> {
    const listing = await this.repo.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');
  
    const [price, fees, media, intelligence, observations, verification, creator] =
      await Promise.all([
        this.repo.findPriceByListingId(id),
        this.repo.findFeesByListingId(id),
        this.repo.findMediaByListingId(id),
        this.repo.findIntelligenceByPropertyId(listing.propertyId),
        this.repo.findObservationsByPropertyId(listing.propertyId),
        this.repo.findPublishedVerificationByPropertyId(listing.propertyId),
        this.repo.findCreatorPublicInfo(listing.createdByUserId, listing.propertyId),
      ]);
  
    return {
      ...listing,
      price,
      fees,
      media,
      intelligence,
      observations,
      verification,
      creator,
    };
  }

  // ---------- Update ----------

  async update(userId: string, id: string, dto: UpdateListingDto) {
    const listing = await this.repo.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');

    await this.assertCanManage(userId, listing);

    if (
      listing.status !== 'DRAFT' &&
      listing.status !== 'ACTIVE' &&
      listing.status !== 'PAUSED'
    ) {
      throw new ConflictException(
        `Cannot edit a listing in ${listing.status} status.`,
      );
    }

    const patch: Record<string, unknown> = {};
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.description !== undefined) patch.description = dto.description;
    if (dto.displayLocation !== undefined)
      patch.displayLocation = dto.displayLocation;
    if (dto.bedrooms !== undefined) patch.bedrooms = dto.bedrooms;
    if (dto.bathrooms !== undefined) patch.bathrooms = dto.bathrooms;
    if (dto.sizeSqm !== undefined) patch.sizeSqm = dto.sizeSqm;
    if (dto.features !== undefined) patch.features = dto.features;

    if (dto.expiresInDays !== undefined) {
      patch.expiresAt = TemporalRuntime.Now.instant().add({
        hours: dto.expiresInDays * 24,
      }) as Temporal.Instant;
    }

    if (Object.keys(patch).length > 0) {
      await this.repo.updateListing(id, patch);
    }

    if (dto.price) {
      await this.repo.replacePrice(id, {
        amount: dto.price.amountNaira,
        currency: dto.price.currency,
        period: dto.price.period,
        years: dto.price.years,
      });
    }

    if (dto.fees !== undefined) {
      await this.repo.deleteFeesByListingId(id);
      if (dto.fees.length > 0) {
        await this.repo.createFees(
          dto.fees.map((f) => ({
            listingId: id,
            type: f.type,
            amount: f.amountNaira,
            currency: f.currency,
            notes: f.notes,
          })),
        );
      }
    }

    return this.getById(id);
  }

  // ---------- Permission helper ----------

  private async assertCanManage(userId: string, listing: ListingRow) {
    if (listing.createdByUserId === userId) return;
    const isLandlord = await this.repo.isVerifiedLandlord(
      userId,
      listing.propertyId,
    );
    if (isLandlord) return;
    throw new ForbiddenException('You cannot manage this listing');
  }

  // ---------- Helpers ----------

  private displayLocationOf(p: {
    placeId: string | null;
    address: string | null;
  }): string {
    return p.address ?? p.placeId ?? '';
  }

  // ---------- Transitions ----------

  async publish(userId: string, id: string): Promise<ListingDetail> {
    const listing = await this.repo.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');

    await this.assertCanManage(userId, listing);

    if (listing.status !== 'DRAFT') {
      throw new ConflictException('Only DRAFT listings can be published');
    }

    // --- Relationship verification gate ---
    const relationship = (await this.repo.findUserRelationship(
      userId,
      listing.propertyId,
    )) as { id: string; relationshipType: string } | null;

    if (!relationship) {
      throw new ForbiddenException(
        'You must have a relationship to this property before publishing.',
      );
    }

    if (
      relationship.relationshipType === 'LANDLORD' ||
      relationship.relationshipType === 'TENANT'
    ) {
      const verified = await this.repo.isRelationshipVerified(
        relationship.id,
      );
      if (!verified) {
        throw new ForbiddenException(
          `Your ${relationship.relationshipType.toLowerCase()} relationship must be verified before publishing.`,
        );
      }
    }
    // --------------------------------------

    const [price, media] = await Promise.all([
      this.repo.findPriceByListingId(id),
      this.repo.findMediaByListingId(id),
    ]);

    if (!price) throw new BadRequestException('A price is required to publish');
    if (media.length === 0)
      throw new BadRequestException('At least one photo is required to publish');
    if (!listing.displayLocation)
      throw new BadRequestException('displayLocation is required to publish');

    const now = TemporalRuntime.Now.instant();
    const expiresAt = listing.expiresAt ?? now.add({ hours: 24 * 30 });

    await this.repo.updateListing(id, {
      status: 'ACTIVE',
      publishedAt: now,
      expiresAt,
    });

    return this.getById(id);
  }



  async pause(userId: string, id: string): Promise<ListingDetail> {
    return this.transition(userId, id, 'ACTIVE', 'PAUSED');
  }

  async activate(userId: string, id: string): Promise<ListingDetail> {
    return this.transition(userId, id, 'PAUSED', 'ACTIVE');
  }

  async withdraw(userId: string, id: string): Promise<ListingDetail> {
    const listing = await this.repo.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');
    await this.assertCanManage(userId, listing);

    if (!['ACTIVE', 'PAUSED', 'DRAFT', 'PENDING_REVIEW'].includes(listing.status)) {
      throw new ConflictException(`Cannot withdraw from status ${listing.status}`);
    }

    await this.repo.updateStatus(id, 'WITHDRAWN');
    return this.getById(id);
  }

  async markFilled(userId: string, id: string): Promise<ListingDetail> {
    return this.transition(userId, id, 'ACTIVE', 'FILLED');
  }

  private async transition(
    userId: string,
    id: string,
    from: ListingStatus,
    to: ListingStatus,
  ): Promise<ListingDetail> {
    const listing = await this.repo.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');
    await this.assertCanManage(userId, listing);

    if (listing.status !== from) {
      throw new ConflictException(`Expected status ${from}, got ${listing.status}`);
    }

    await this.repo.updateStatus(id, to);
    return this.getById(id);
  }

  async browse(dto: BrowseListingsDto): Promise<ListingBrowseResult> {
    return this.repo.browse({
      stateId: dto.stateId,
      placeId: dto.placeId,
      kind: dto.kind,
      propertyType: dto.propertyType,
      bedrooms: dto.bedrooms,
      q: dto.q,
      sort: dto.sort,
      cursor: dto.cursor,
      limit: dto.limit ?? 20,
      minPriceNaira: dto.minPriceNaira,
      maxPriceNaira: dto.maxPriceNaira,
    });
  }

  async recordReferral(params: {
    listingId: string;
    userId?: string;
    anonymousId?: string;
    sessionId?: string;
  }) {
    const listing = await this.repo.findById(params.listingId);
    if (!listing) throw new NotFoundException('Listing not found');
    if (listing.status !== 'ACTIVE') {
      throw new ConflictException('Listing is not active');
    }
  
    await this.repo.createReferral({
      listingId: listing.id,
      propertyId: listing.propertyId,
      anonymousId: params.anonymousId,
      userId: params.userId,
      sessionId: params.sessionId,
    });
  
    return { success: true };
  }

  async flag(userId: string, id: string, reason: string): Promise<ListingDetail> {
    const listing = await this.repo.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');
    if (listing.status !== 'ACTIVE' && listing.status !== 'PAUSED') {
      throw new ConflictException(`Cannot flag from status ${listing.status}`);
    }
    await this.repo.updateListing(id, {
      status: 'PENDING_REVIEW',
      flaggedAt: TemporalRuntime.Now.instant(),
      flaggedByUserId: userId,
      flagReason: reason,
    });
    return this.getById(id);
  }
  
  async approve(userId: string, id: string): Promise<ListingDetail> {
    const listing = await this.repo.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');
    if (listing.status !== 'PENDING_REVIEW') {
      throw new ConflictException('Only PENDING_REVIEW listings can be approved');
    }
    await this.repo.updateListing(id, {
      status: 'ACTIVE',
      flaggedAt: null,
      flaggedByUserId: null,
      flagReason: null,
    });
    return this.getById(id);
  }
  
  async reject(userId: string, id: string): Promise<ListingDetail> {
    const listing = await this.repo.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');
    if (listing.status !== 'PENDING_REVIEW') {
      throw new ConflictException('Only PENDING_REVIEW listings can be rejected');
    }
    await this.repo.updateStatus(id, 'WITHDRAWN');
    return this.getById(id);
  }

  async getMyListings(userId: string) {
    const listings = await this.repo.findByUser(userId);
  
    // We can batch fetch prices and media here just like the browse endpoint
    // For brevity, let's just return the basic listing data for now.
    // (If you need the images/prices in the dashboard list, I'll add the batch join).
    
    return listings;
  }

  async addMedia(userId: string, listingId: string, mediaIds: string[]) {
    const listing = await this.repo.findById(listingId);
    if (!listing) throw new NotFoundException('Listing not found');

    await this.assertCanManage(userId, listing);

    if (!mediaIds || mediaIds.length === 0) {
      throw new BadRequestException('No media IDs provided');
    }

    await this.repo.attachMedia({ listingId, mediaIds });
    return { success: true };
  }

  async deleteDraft(userId: string, id: string): Promise<{ success: boolean }> {
    const listing = await this.repo.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');
  
    await this.assertCanManage(userId, listing);
  
    if (listing.status !== 'DRAFT') {
      throw new ConflictException(
        'Only drafts can be deleted. Pause or withdraw published listings instead.',
      );
    }
  
    await this.repo.softDeleteListing(id);
    return { success: true };
  }

  async getManageById(userId: string, id: string): Promise<ListingDetail> {
    const listing = await this.repo.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');
  
    await this.assertCanManage(userId, listing);
  
    const [price, fees, media, intelligence, observations, verification, creator, property] =
      await Promise.all([
        this.repo.findPriceByListingId(id),
        this.repo.findFeesByListingId(id),
        this.repo.findMediaByListingId(id),
        this.repo.findIntelligenceByPropertyId(listing.propertyId),
        this.repo.findObservationsByPropertyId(listing.propertyId),
        this.repo.findPublishedVerificationByPropertyId(listing.propertyId),
        this.repo.findCreatorPublicInfo(listing.createdByUserId, listing.propertyId),
        this.repo.findPropertyById(listing.propertyId),
      ]);
  
    return {
      ...listing,
      price,
      fees,
      media,
      intelligence,
      observations,
      verification,
      creator,
      property,
    };
  }

  async reactivate(userId: string, id: string): Promise<ListingDetail> {
    const listing = await this.repo.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');
    await this.assertCanManage(userId, listing);
  
    if (listing.status !== 'WITHDRAWN') {
      throw new ConflictException(
        `Cannot reactivate from status ${listing.status}. Only WITHDRAWN listings can be republished.`,
      );
    }
  
    // Same gates as publish
    const relationship = (await this.repo.findUserRelationship(
      userId,
      listing.propertyId,
    )) as { id: string; relationshipType: string } | null;
  
    if (!relationship) {
      throw new ForbiddenException(
        'You must have a relationship to this property before republishing.',
      );
    }
  
    if (
      relationship.relationshipType === 'LANDLORD' ||
      relationship.relationshipType === 'TENANT'
    ) {
      const verified = await this.repo.isRelationshipVerified(relationship.id);
      if (!verified) {
        throw new ForbiddenException(
          `Your ${relationship.relationshipType.toLowerCase()} relationship must be verified before republishing.`,
        );
      }
    }
  
    const [price, media] = await Promise.all([
      this.repo.findPriceByListingId(id),
      this.repo.findMediaByListingId(id),
    ]);
  
    if (!price) throw new BadRequestException('A price is required to republish');
    if (media.length === 0) throw new BadRequestException('At least one photo is required to republish');
  
    const now = TemporalRuntime.Now.instant();
    const expiresAt = now.add({ hours: 24 * 30 });
  
    await this.repo.updateListing(id, {
      status: 'ACTIVE',
      publishedAt: now,
      expiresAt,
    });
  
    return this.getById(id);
  }

  async removeMedia(
    userId: string,
    listingId: string,
    mediaId: string,
  ): Promise<{ success: boolean }> {
    const listing = await this.repo.findById(listingId);
    if (!listing) throw new NotFoundException('Listing not found');
    await this.assertCanManage(userId, listing);
  
    if (
      listing.status !== 'DRAFT' &&
      listing.status !== 'ACTIVE' &&
      listing.status !== 'PAUSED'
    ) {
      throw new ConflictException(
        `Cannot edit photos in ${listing.status} status.`,
      );
    }
  
    await this.repo.detachMedia(listingId, mediaId);
    return { success: true };
  }

  
}