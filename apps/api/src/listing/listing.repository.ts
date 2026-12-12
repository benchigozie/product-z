import { Injectable } from '@nestjs/common';
import { or } from '@prisma/orm-postgres/orm-client';
import { PrismaService } from '../prisma.service.js';
import type {
  ListingFeeRow,
  ListingMediaRow,
  ListingPriceRow,
  ListingRow,
  PropertyType,
  FeeType,
  ListingStatus,
  ListingBrowseItem,
  IntelligenceRow,
  ObservationRow,
  VerificationRow,
} from './types/listing-result.type.js';

import { Temporal } from '@js-temporal/polyfill';

type PropertyRow = {
  id: string;
  name: string | null;
  propertyType: PropertyType;
  stateId: string;
  placeId: string | null;
  address: string | null;
  street: string | null;
  houseNumber: string | null;
  unitIdentifier: string | null;
  landmark: string | null;
  isProvisional: boolean;
  createdByUserId: string | null;
  mergedIntoId: string | null;
};

@Injectable()
export class ListingRepository {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Property (dedup flow) ----------

  async findPropertyById(id: string): Promise<PropertyRow | null> {
    return this.prisma.db.orm.public.Property
      .where({ id })
      .first() as Promise<PropertyRow | null>;
  }

  async searchProperties(params: {
    stateId: string;
    q: string;
    limit?: number;
  }): Promise<PropertyRow[]> {
    const like = `%${params.q}%`;
    const result = await this.prisma.db.orm.public.Property
      .where((p) => p.stateId.eq(params.stateId))
      .where((p) => p.mergedIntoId.isNull())
      .where((p) =>
        or(
          p.name.ilike(like),
          p.address.ilike(like),
          p.street.ilike(like),
        ),
      )
      .limit(params.limit ?? 10)
      .all();
    return result as PropertyRow[];
  }

  async createProvisionalProperty(data: {
    propertyType: PropertyType;
    countryId: string;
    stateId: string;
    placeId?: string;
    address?: string;
    street?: string;
    houseNumber?: string;
    unitIdentifier?: string;
    landmark?: string;
    latitude?: number;
    longitude?: number;
    bedrooms?: number;
    bathrooms?: number;
    sizeSqm?: number;
    createdByUserId: string;
  }): Promise<PropertyRow> {
    return this.prisma.db.orm.public.Property.create({
      ...data,
      isProvisional: true,
    }) as Promise<PropertyRow>;
  }

  // ---------- Listing ----------

  async createListing(data: {
    propertyId: string;
    createdByUserId: string;
    kind: 'RENT' | 'SALE';
    title: string;
    description?: string;
    displayLocation: string;
    bedrooms?: number;
    bathrooms?: number;
    sizeSqm?: number;
    features?: any;
    expiresAt?: Temporal.Instant;
  }): Promise<ListingRow> {
    return this.prisma.db.orm.public.Listing.create({
      propertyId: data.propertyId,
      createdByUserId: data.createdByUserId,
      kind: data.kind,
      status: 'DRAFT',
      title: data.title,
      description: data.description ?? null,
      displayLocation: data.displayLocation,
      bedrooms: data.bedrooms ?? null,
      bathrooms: data.bathrooms ?? null,
      sizeSqm: data.sizeSqm ?? null,
      features: data.features as any,
      expiresAt: data.expiresAt ?? null,
    }) as Promise<ListingRow>;
  }

  async createPrice(data: {
    listingId: string;
    amount: number;
    currency: string;
    period: 'MONTHLY' | 'YEARLY' | 'TOTAL';
    years?: number;
  }): Promise<void> {
    await this.prisma.db.orm.public.ListingPrice.create({
      listingId: data.listingId,
      amount: data.amount,
      currency: data.currency,
      period: data.period,
      years: data.years ?? null,
    });
  }

  async createFees(
    fees: Array<{
      listingId: string;
      type: FeeType;
      amount: number;
      currency: string;
      notes?: string;
    }>,
  ): Promise<void> {
    if (fees.length === 0) return;
    await this.prisma.db.orm.public.ListingFee.createAll(fees);
  }

  

  async findById(id: string): Promise<ListingRow | null> {
    return this.prisma.db.orm.public.Listing
      .where({ id })
      .first() as Promise<ListingRow | null>;
  }

  async findPriceByListingId(
    listingId: string,
  ): Promise<ListingPriceRow | null> {
    return this.prisma.db.orm.public.ListingPrice
      .where({ listingId })
      .first() as Promise<ListingPriceRow | null>;
  }

  async findFeesByListingId(listingId: string): Promise<ListingFeeRow[]> {
    const rows = await this.prisma.db.orm.public.ListingFee
      .where({ listingId })
      .all();
    return rows as ListingFeeRow[];
  }

  // Updated: Fetch URLs for the media
  async findMediaByListingId(listingId: string): Promise<ListingMediaRow[]> {
    const rows = await this.prisma.db.orm.public.ListingMedia
      .where({ listingId })
      .all() as any[];

    const mediaIds = rows.map((r) => r.mediaId);
    if (mediaIds.length === 0) return [];

    const mediaObjects = (await this.prisma.db.orm.public.Media
      .where((m: any) => m.id.in(mediaIds))
      .all()) as Array<{ id: string; url: string }>;

    const urlById = new Map(mediaObjects.map((m) => [m.id, m.url]));

    return rows.map((r) => ({
      id: r.id,
      listingId: r.listingId,
      mediaId: r.mediaId,
      sortOrder: r.sortOrder,
      caption: r.caption,
      createdAt: r.createdAt,
      url: urlById.get(r.mediaId) ?? '',
    }));
  }

  async findIntelligenceByPropertyId(
    propertyId: string,
  ): Promise<IntelligenceRow | null> {
    return this.prisma.db.orm.public.Intelligence
      .where({ propertyId })
      .first() as Promise<IntelligenceRow | null>;
  }

  async findObservationsByPropertyId(
    propertyId: string,
  ): Promise<ObservationRow[]> {
    const rows = await this.prisma.db.orm.public.Observation
      .where({ propertyId })
      .orderBy((o: any) => o.observedAt.desc())
      .limit(20)
      .all();
    return rows as ObservationRow[];
  }

  async findPublishedVerificationByPropertyId(
    propertyId: string,
  ): Promise<VerificationRow | null> {
    return this.prisma.db.orm.public.VerificationReport
      .where({ propertyId })
      .where((r: any) => r.status.eq('PUBLISHED'))
      .first() as Promise<VerificationRow | null>;
  }

  async updateListing(
    id: string,
    data: Record<string, unknown>,
  ): Promise<ListingRow | null> {
    return this.prisma.db.orm.public.Listing
      .where({ id })
      .update(data) as Promise<ListingRow | null>;
  }

  async replacePrice(
    listingId: string,
    data: {
      amount: number;
      currency: string;
      period: 'MONTHLY' | 'YEARLY' | 'TOTAL';
      years?: number;
    },
  ): Promise<void> {
    await this.prisma.db.orm.public.ListingPrice
      .where({ listingId })
      .update({
        amount: data.amount,
        currency: data.currency,
        period: data.period,
        years: data.years ?? null,
      });
  }

  async deleteFeesByListingId(listingId: string): Promise<void> {
    await this.prisma.db.orm.public.ListingFee.where({ listingId }).deleteAll();
  }

  async deleteMediaByListingId(listingId: string): Promise<void> {
    await this.prisma.db.orm.public.ListingMedia
      .where({ listingId })
      .deleteAll();
  }

  // ---------- Permission helper ----------

  async isVerifiedLandlord(
    userId: string,
    propertyId: string,
  ): Promise<boolean> {
    const rel = (await this.prisma.db.orm.public.UserPropertyRelationship
      .where({
        userId,
        propertyId,
        relationshipType: 'LANDLORD',
      })
      .first()) as { id: string } | null;

    if (!rel) return false;

    const verification = await this.prisma.db.orm.public.RelationshipVerification
      .where({
        relationshipId: rel.id,
        status: 'VERIFIED',
      })
      .first();

    return verification !== null;
  }

  async updateStatus(id: string, status: ListingStatus): Promise<ListingRow | null> {
    return this.prisma.db.orm.public.Listing
      .where({ id })
      .update({ status }) as Promise<ListingRow | null>;
  }

  async findExpiredActiveListings(now: Temporal.Instant): Promise<ListingRow[]> {
    const rows = await this.prisma.db.orm.public.Listing
      .where((l) => l.status.eq('ACTIVE'))
      .where((l) => l.expiresAt.isNotNull())
      .where((l) => l.expiresAt.lt(now))
      .all();
    return rows as ListingRow[];
  }

  // ---------- Browse ----------

  async browse(params: {
    stateId?: string;
    placeId?: string;
    kind?: 'RENT' | 'SALE';
    propertyType?: PropertyType[];
    bedrooms?: number;
    q?: string;
    sort?: 'newest';
    cursor?: string;
    limit: number;
    minPriceNaira?: number;
    maxPriceNaira?: number;
  }): Promise<{ items: ListingBrowseItem[]; nextCursor: string | null }> {
    // ... (keep the existing browse logic exactly as it is) ...
    const limit = Math.min(params.limit, 50);
    
    // 1. Location / propertyType
    let propertyIds: string[] | undefined;
    if (params.stateId || params.placeId || (params.propertyType && params.propertyType.length > 0)) {
      let propQuery = this.prisma.db.orm.public.Property.where((p) => p.mergedIntoId.isNull());
      if (params.stateId) propQuery = propQuery.where({ stateId: params.stateId });
      if (params.placeId) propQuery = propQuery.where({ placeId: params.placeId });
      if (params.propertyType && params.propertyType.length > 0) {
        propQuery = propQuery.where((p) => p.propertyType.in(params.propertyType as any));
      }
      const props = (await propQuery.select('id').all()) as { id: string }[];
      propertyIds = props.map((p) => p.id);
      if (propertyIds.length === 0) return { items: [], nextCursor: null };
    }

    // 2. Price
    let priceListingIds: string[] | undefined;
    if (params.minPriceNaira !== undefined || params.maxPriceNaira !== undefined) {
      let priceQuery = this.prisma.db.orm.public.ListingPrice;
      if (params.minPriceNaira !== undefined) priceQuery = priceQuery.where((lp) => lp.amount.gte(params.minPriceNaira as any));
      if (params.maxPriceNaira !== undefined) priceQuery = priceQuery.where((lp) => lp.amount.lte(params.maxPriceNaira as any));
      const prices = (await priceQuery.select('listingId').all()) as { listingId: string }[];
      priceListingIds = prices.map((p) => p.listingId);
      if (priceListingIds.length === 0) return { items: [], nextCursor: null };
    }

    // 3. Build query
    let query = this.prisma.db.orm.public.Listing
      .where({ status: 'ACTIVE' })
      .where((l) => l.deletedAt.isNull());
    if (params.kind) query = query.where({ kind: params.kind });
    if (params.bedrooms !== undefined) query = query.where((l) => l.bedrooms.gte(params.bedrooms!));
    if (propertyIds) query = query.where((l) => l.propertyId.in(propertyIds));
    if (priceListingIds) query = query.where((l) => l.id.in(priceListingIds));
    if (params.q) query = query.where((l) => l.title.ilike(`%${params.q}%`));
    if (params.cursor) query = query.where((l) => l.id.gt(params.cursor!));
    
    query = query.orderBy((l) => l.publishedAt.desc());
    const rows = (await query.limit(limit + 1).all()) as any[];
    const hasNext = rows.length > limit;
    const items = hasNext ? rows.slice(0, limit) : rows;

    const listingIds = items.map((r) => r.id);
    if (listingIds.length === 0) return { items: [], nextCursor: null };

    const prices = (await this.prisma.db.orm.public.ListingPrice.where((lp) => lp.listingId.in(listingIds)).all()) as any[];
    const priceByListing = new Map(prices.map((p) => [p.listingId, p]));

    const feeRows = (await this.prisma.db.orm.public.ListingFee.where((lf) => lf.listingId.in(listingIds)).where({ type: 'INSPECTION_FEE' }).all()) as any[];
    const feeSet = new Set(feeRows.map((f) => f.listingId));

    const mediaRows = (await this.prisma.db.orm.public.ListingMedia.where((lm) => lm.listingId.in(listingIds)).all()) as any[];
    const firstMediaByListing = new Map<string, { mediaId: string; sortOrder: number }>();
    for (const m of mediaRows) {
      const existing = firstMediaByListing.get(m.listingId);
      if (!existing || m.sortOrder < existing.sortOrder) firstMediaByListing.set(m.listingId, m);
    }

    const mediaIds = Array.from(firstMediaByListing.values()).map((m) => m.mediaId);
    const mediaObjects = mediaIds.length ? ((await this.prisma.db.orm.public.Media.where((m) => m.id.in(mediaIds)).all()) as any[]) : [];
    const urlById = new Map(mediaObjects.map((m) => [m.id, m.url]));

    const propertyIdsForItems = items.map((r: any) => r.propertyId);
    const intelligences = propertyIdsForItems.length ? ((await this.prisma.db.orm.public.Intelligence.where((i) => i.propertyId.in(propertyIdsForItems)).all()) as any[]) : [];
    const intelligenceByProperty = new Map(intelligences.filter((i) => i.propertyId).map((i) => [i.propertyId as string, i]));

    const publishedReports = propertyIdsForItems.length ? ((await this.prisma.db.orm.public.VerificationReport.where((r) => r.propertyId.in(propertyIdsForItems)).where((r) => r.status.eq('PUBLISHED')).all()) as any[]) : [];
    const reportByProperty = new Map<string, any>();
    for (const r of publishedReports) {
      const existing = reportByProperty.get(r.propertyId);
      if (!existing || String(r.publishedAt) > String(existing.publishedAt)) reportByProperty.set(r.propertyId, r);
    }

    const observations = propertyIdsForItems.length ? ((await this.prisma.db.orm.public.Observation.where((o) => o.propertyId.in(propertyIdsForItems)).all()) as any[]) : [];
    const auditCountByProperty = new Map<string, number>();
    for (const o of observations) {
      if (!o.propertyId) continue;
      auditCountByProperty.set(o.propertyId, (auditCountByProperty.get(o.propertyId) ?? 0) + 1);
    }

    const resultItems: ListingBrowseItem[] = items.map((r: any) => {
      const price = priceByListing.get(r.id);
      const firstMedia = firstMediaByListing.get(r.id);
      const intel = intelligenceByProperty.get(r.propertyId);
      const report = reportByProperty.get(r.propertyId);
      const overall = intel?.overall as { score?: number } | null | undefined;
      const categories = intel?.categories as any;
      const floodKey = categories?.floodRisk ?? categories?.flooding;

      return {
        id: r.id,
        kind: r.kind,
        title: r.title,
        displayLocation: r.displayLocation,
        bedrooms: r.bedrooms,
        bathrooms: r.bathrooms,
        sizeSqm: r.sizeSqm,
        publishedAt: r.publishedAt,
        price: price ? { amount: price.amount, currency: price.currency, period: price.period, years: price.years } : null,
        hasInspectionFee: feeSet.has(r.id),
        primaryPhotoUrl: firstMedia ? (urlById.get(firstMedia.mediaId) ?? null) : null,
        isVerified: !!report,
        lastAuditedAt: report?.publishedAt ?? null,
        hasWalkthrough: !!report?.recordingUrl,
        auditScore: overall?.score ?? null,
        auditBreakdown: categories ? {
          power: categories.power?.score != null ? { score: categories.power.score, label: categories.power.label ?? '' } : null,
          water: categories.water?.score != null ? { score: categories.water.score, label: categories.water.label ?? '' } : null,
          floodRisk: floodKey?.score != null ? { score: floodKey.score, label: floodKey.label ?? '' } : null,
        } : null,
        residentAuditCount: auditCountByProperty.get(r.propertyId) ?? 0,
      };
    });

    return { items: resultItems, nextCursor: hasNext ? items[items.length - 1].id : null };
  }

  // ---------- Referral ----------

  async createReferral(data: {
    listingId: string;
    propertyId: string;
    anonymousId?: string;
    userId?: string;
    sessionId?: string;
  }): Promise<void> {
    await this.prisma.db.orm.public.ListingReferral.create({
      listingId: data.listingId,
      propertyId: data.propertyId,
      anonymousId: data.anonymousId ?? null,
      userId: data.userId ?? null,
      sessionId: data.sessionId ?? null,
    });
  }

  async findCreatorPublicInfo(
    userId: string,
    propertyId: string,
  ): Promise<{
    id: string;
    displayName: string | null;
    avatarUrl: string | null;
    idVerificationStatus: string;
    roleOnProperty: 'LANDLORD' | 'AGENT' | 'TENANT' | null;
    roleVerified: boolean;
  } | null> {
    const user = (await this.prisma.db.orm.public.User
      .where({ id: userId })
      .first()) as {
        id: string;
        idVerificationStatus: string;
      } | null;
  
    if (!user) return null;
  
    const profile = (await this.prisma.db.orm.public.UserProfile
      .where({ userId })
      .first()) as { displayName: string | null; avatarUrl: string | null } | null;
  
    const relationship = (await this.prisma.db.orm.public.UserPropertyRelationship
      .where({ userId, propertyId })
      .first()) as {
        id: string;
        relationshipType: 'LANDLORD' | 'AGENT' | 'TENANT';
      } | null;
  
    let roleVerified = false;
    if (relationship) {
      const verification = await this.prisma.db.orm.public.RelationshipVerification
        .where({ relationshipId: relationship.id, status: 'VERIFIED' })
        .first();
      roleVerified = verification !== null;
    }
  
    return {
      id: user.id,
      displayName: profile?.displayName ?? null,
      avatarUrl: profile?.avatarUrl ?? null,
      idVerificationStatus: user.idVerificationStatus,
      roleOnProperty: relationship?.relationshipType ?? null,
      roleVerified,
    };
  }

  async findUserRelationship(userId: string, propertyId: string) {
    return this.prisma.db.orm.public.UserPropertyRelationship
      .where({ userId, propertyId })
      .first();
  }
  
  async isRelationshipVerified(relationshipId: string): Promise<boolean> {
    const v = await this.prisma.db.orm.public.RelationshipVerification
      .where({ relationshipId, status: 'VERIFIED' })
      .first();
    return v !== null;
  }

  async findByUser(userId: string): Promise<ListingRow[]> {
    const rows = await this.prisma.db.orm.public.Listing
      .where({ createdByUserId: userId })
      .where((l: any) => l.deletedAt.isNull())
      .orderBy((l: any) => l.createdAt.desc())
      .all();
    return rows as ListingRow[];
  }

  async attachMedia(params: {
    listingId: string;
    mediaIds: string[];
    sortOrderStart?: number;
  }): Promise<void> {
    if (params.mediaIds.length === 0) return;

    // Filter out media that's already attached to this listing
    const existing = (await this.prisma.db.orm.public.ListingMedia
      .where({ listingId: params.listingId })
      .all()) as { mediaId: string }[];
    const existingSet = new Set(existing.map((e) => e.mediaId));
    const newIds = params.mediaIds.filter((id) => !existingSet.has(id));
    if (newIds.length === 0) return;

    const rows = newIds.map((mediaId, i) => ({
      listingId: params.listingId,
      mediaId,
      sortOrder: (params.sortOrderStart ?? 0) + i,
    }));
    await this.prisma.db.orm.public.ListingMedia.createAll(rows);
  }

  async createRelationship(data: {
    userId: string;
    propertyId: string;
    relationshipType: 'LANDLORD' | 'AGENT' | 'TENANT';
  }): Promise<{ id: string }> {
    return this.prisma.db.orm.public.UserPropertyRelationship.create({
      userId: data.userId,
      propertyId: data.propertyId,
      relationshipType: data.relationshipType,
      startedAt: Temporal.Now.instant(),
      startedAtPrecision: 'DAY',
    }) as Promise<{ id: string }>;
  }

  async createRelationshipVerification(data: {
    relationshipId: string;
    status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  }): Promise<void> {
    await this.prisma.db.orm.public.RelationshipVerification.create({
      relationshipId: data.relationshipId,
      status: data.status,
      method: 'ADMIN_REVIEW',
    });
  }

  async softDeleteListing(id: string): Promise<void> {
    await this.prisma.db.orm.public.Listing
      .where({ id })
      .update({ deletedAt: Temporal.Now.instant() });
  }

  async detachMedia(listingId: string, mediaId: string): Promise<void> {
    await this.prisma.db.orm.public.ListingMedia
      .where({ listingId, mediaId })
      .deleteAll();
  }
}