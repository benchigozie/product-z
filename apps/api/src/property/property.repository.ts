import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma.service.js';
import { CreatePropertyDto } from './dto/create-property.dto.js';
import type { PropertyListResult, PropertyResult } from './types/property-result.type.js';

import { Temporal } from '@js-temporal/polyfill';

export type PropertyTypeLiteral =
  | 'ESTATE' | 'COMPOUND' | 'BUILDING' | 'HOUSE' | 'APARTMENT'
  | 'HOSTEL' | 'UNIT' | 'SHOP' | 'OFFICE' | 'WAREHOUSE' | 'LAND';

export type TxClient = Parameters<
  Parameters<PrismaService['db']['transaction']>[0]
>[0] & {
  orm: PrismaService['db']['orm'];
  sql: PrismaService['db']['sql'];
};

@Injectable()
export class PropertyRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const plan = this.prisma.db.sql.public.property
      .select(
        'id',
        'name',
        'propertyType',
        'countryId',
        'stateId',
        'placeId',
        'address',
        'street',
        'houseNumber',
        'unitIdentifier',
        'landmark',
        'latitude',
        'longitude',
        'createdAt',
        'updatedAt',
      )
      .build();

    const result = await this.prisma.db.runtime().query(plan);

    console.log('FIND ALL RESULT:', result);

    return result;
  }

  async create(data: CreatePropertyDto) {
    const plan = this.prisma.db.sql.public.property
      .insert([
        {
          name: data.name,
          propertyType: data.propertyType,
          countryId: data.countryId,
          stateId: data.stateId,
          placeId: data.placeId,
          address: data.address,
          street: data.street,
          houseNumber: data.houseNumber,
          unitIdentifier: data.unitIdentifier,
          landmark: data.landmark,
          latitude: data.latitude,
          longitude: data.longitude,
        },
      ])
      .returning(
        'id',
        'name',
        'propertyType',
        'countryId',
        'stateId',
        'placeId',
        'address',
        'street',
        'houseNumber',
        'unitIdentifier',
        'landmark',
        'latitude',
        'longitude',
        'createdAt',
        'updatedAt',
      )
      .build();

    const result = await this.prisma.db.runtime().query(plan);

    return result;
  }

  async findById(id: string): Promise<PropertyResult> {
    return this.prisma.db.orm.public.Property.first({ id });
  }

  async findByPlaceId(placeId: string): Promise<PropertyListResult> {
    return this.prisma.db.orm.public.Property
      .where({ placeId })
      .all();
  }

  // ---------- Merge / unmerge (unchanged) ----------

  async mergePropertiesTx(
    tx: TxClient,
    params: {
      sourceId: string;
      targetId: string;
      actorUserId: string;
      reason?: string;
    },
  ): Promise<{ mergeId: string }> {
    const { sourceId, targetId, actorUserId, reason } = params;

    const merge = (await tx.orm.public.PropertyMerge.create({
      fromPropertyId: sourceId,
      toPropertyId: targetId,
      actorId: actorUserId,
      reason: reason ?? null,
    })) as { id: string };
    const mergeId = merge.id;

    await tx.orm.public.Listing
      .where({ propertyId: sourceId })
      .updateAll({ propertyId: targetId });

    await tx.orm.public.Observation
      .where({ propertyId: sourceId })
      .updateAll({ propertyId: targetId });

    const sourceMedia = (await tx.orm.public.PropertyMedia
      .where({ propertyId: sourceId })
      .all()) as Array<{ id: string; mediaId: string }>;

    const targetMedia = (await tx.orm.public.PropertyMedia
      .where({ propertyId: targetId })
      .all()) as Array<{ mediaId: string }>;

    const targetMediaIds = new Set(targetMedia.map((m) => m.mediaId));

    for (const media of sourceMedia) {
      if (targetMediaIds.has(media.mediaId)) {
        await tx.orm.public.PropertyMedia
          .where({ id: media.id })
          .update({
            hiddenAt: Temporal.Now.instant(),
            hiddenByMergeId: mergeId,
          });
      } else {
        await tx.orm.public.PropertyMedia
          .where({ id: media.id })
          .update({ propertyId: targetId });
      }
    }

    await tx.orm.public.UserPropertyRelationship
      .where({ propertyId: sourceId })
      .updateAll({ propertyId: targetId });

    const asParent = (await tx.orm.public.PropertyRelationship
      .where({ parentPropertyId: sourceId })
      .all()) as Array<{ id: string; childPropertyId: string }>;

    for (const rel of asParent) {
      if (rel.childPropertyId === targetId) {
        await tx.orm.public.PropertyRelationship.where({ id: rel.id }).delete();
        continue;
      }
      const existing = await tx.orm.public.PropertyRelationship
        .where({
          parentPropertyId: targetId,
          childPropertyId: rel.childPropertyId,
        })
        .first();
      if (existing) {
        await tx.orm.public.PropertyRelationship.where({ id: rel.id }).delete();
      } else {
        await tx.orm.public.PropertyRelationship
          .where({ id: rel.id })
          .update({ parentPropertyId: targetId });
      }
    }

    const asChild = (await tx.orm.public.PropertyRelationship
      .where({ childPropertyId: sourceId })
      .first()) as { id: string; parentPropertyId: string } | null;

    if (asChild) {
      if (asChild.parentPropertyId === targetId) {
        await tx.orm.public.PropertyRelationship.where({ id: asChild.id }).delete();
      } else {
        const existing = await tx.orm.public.PropertyRelationship
          .where({
            parentPropertyId: asChild.parentPropertyId,
            childPropertyId: targetId,
          })
          .first();
        if (existing) {
          await tx.orm.public.PropertyRelationship.where({ id: asChild.id }).delete();
        } else {
          await tx.orm.public.PropertyRelationship
            .where({ id: asChild.id })
            .update({ childPropertyId: targetId });
        }
      }
    }

    await tx.orm.public.VerificationReport
      .where({ propertyId: sourceId })
      .updateAll({ propertyId: targetId });

    await tx.orm.public.Inspection
      .where({ propertyId: sourceId })
      .updateAll({ propertyId: targetId });

    await tx.orm.public.ListingReferral
      .where({ propertyId: sourceId })
      .updateAll({ propertyId: targetId });

    const sourceIntelligence = await tx.orm.public.Intelligence
      .where({ propertyId: sourceId })
      .first();
    if (sourceIntelligence) {
      const targetIntelligence = await tx.orm.public.Intelligence
        .where({ propertyId: targetId })
        .first();
      if (targetIntelligence) {
        await tx.orm.public.Intelligence
          .where({ propertyId: sourceId })
          .delete();
      } else {
        await tx.orm.public.Intelligence
          .where({ propertyId: sourceId })
          .update({ propertyId: targetId });
      }
    }

    await tx.orm.public.Property
      .where({ id: sourceId })
      .update({ mergedIntoId: targetId });

    for (const propertyId of [sourceId, targetId]) {
      await tx.orm.public.MatchSuggestion
        .where({ status: 'PENDING' })
        .where((s) => s.sourcePropertyId.eq(propertyId))
        .updateAll({ status: 'EXPIRED' });

      await tx.orm.public.MatchSuggestion
        .where({ status: 'PENDING' })
        .where((s) => s.candidatePropertyId.eq(propertyId))
        .updateAll({ status: 'EXPIRED' });
    }

    return { mergeId };
  }

  async reverseMergeTx(
    tx: TxClient,
    params: { mergeId: string; actorUserId: string },
  ): Promise<void> {
    const { mergeId, actorUserId } = params;

    const merge = (await tx.orm.public.PropertyMerge
      .where({ id: mergeId })
      .first()) as {
      id: string;
      fromPropertyId: string;
      toPropertyId: string;
      createdAt: Date;
    } | null;
    if (!merge) {
      throw new Error(`PropertyMerge ${mergeId} not found`);
    }
    const sourceId = merge.fromPropertyId;
    const targetId = merge.toPropertyId;

    await tx.orm.public.Property
      .where({ id: sourceId })
      .update({ mergedIntoId: null });

    await tx.orm.public.PropertyMedia
      .where({ hiddenByMergeId: mergeId })
      .updateAll({ hiddenAt: null, hiddenByMergeId: null });

    await tx.orm.public.Listing
      .where({ propertyId: targetId })
      .where((l) => l.createdAt.lt(merge.createdAt))
      .updateAll({ propertyId: sourceId });

    await tx.orm.public.Observation
      .where({ propertyId: targetId })
      .where((o) => o.createdAt.lt(merge.createdAt))
      .updateAll({ propertyId: sourceId });

    await tx.orm.public.PropertyMerge
      .where({ id: mergeId })
      .update({
        reversedAt: Temporal.Now.instant(),
        reversedById: actorUserId,
      });
  }

  // ---------- Dedup ----------

  async findExactMatch(params: {
    stateId: string;
    address: string;
    unitIdentifier?: string | null;
    propertyType: PropertyTypeLiteral;
  }): Promise<{ id: string } | null> {
    const normalizedAddress = params.address.trim().toLowerCase();
    const normalizedUnit = params.unitIdentifier?.trim().toLowerCase() || null;

    const candidates = (await this.prisma.db.orm.public.Property
      .where({ stateId: params.stateId })
      .where((p: any) => p.mergedIntoId.isNull())
      .all()) as Array<{
        id: string;
        address: string | null;
        unitIdentifier: string | null;
        propertyType: string;
      }>;

    const match = candidates.find((p) => {
      const pAddr = (p.address ?? '').trim().toLowerCase();
      const pUnit = (p.unitIdentifier ?? '').trim().toLowerCase() || null;
      return (
        pAddr === normalizedAddress &&
        pUnit === normalizedUnit &&
        p.propertyType === params.propertyType
      );
    });

    return match ? { id: match.id } : null;
  }

  // ---------- Landlord property creation ----------

  async createWithLandlord(params: {
    userId: string;
    propertyType: PropertyTypeLiteral;
    countryId: string;
    stateId: string;
    placeId?: string;
    name?: string;
    address?: string;
    street?: string;
    houseNumber?: string;
    unitIdentifier?: string;
    landmark?: string;
    latitude?: number;
    longitude?: number;
  }): Promise<{ propertyId: string; relationshipId: string }> {
    const plan = this.prisma.db.sql.public.property
      .insert([
        {
          name: params.name ?? null,
          propertyType: params.propertyType,
          countryId: params.countryId,
          stateId: params.stateId,
          placeId: params.placeId ?? null,
          address: params.address ?? null,
          street: params.street ?? null,
          houseNumber: params.houseNumber ?? null,
          unitIdentifier: params.unitIdentifier ?? null,
          landmark: params.landmark ?? null,
          latitude: params.latitude ?? null,
          longitude: params.longitude ?? null,
          isProvisional: false,
          createdByUserId: params.userId,
        },
      ])
      .returning('id')
      .build();

    const inserted = (await this.prisma.db.runtime().query(plan)) as Array<{ id: string }>;
    const propertyId = inserted[0]?.id;
    if (!propertyId) throw new Error('Failed to create property');

    const relationship = (await this.prisma.db.orm.public.UserPropertyRelationship.create({
      userId: params.userId,
      propertyId,
      relationshipType: 'LANDLORD',
      startedAt: Temporal.Now.instant(),
      startedAtPrecision: 'DAY',
    })) as { id: string };

    await this.prisma.db.orm.public.RelationshipVerification.create({
      relationshipId: relationship.id,
      status: 'PENDING',
      method: 'ADMIN_REVIEW',
    });

    return { propertyId, relationshipId: relationship.id };
  }

  async createChildUnit(params: {
    parentPropertyId: string;
    userId: string;
    name: string;
    propertyType: PropertyTypeLiteral;
    countryId: string;
    stateId: string;
    placeId?: string;
    address?: string;
    unitIdentifier: string;
  }): Promise<void> {
    const leafTypes = ['APARTMENT', 'UNIT', 'SHOP', 'OFFICE', 'HOUSE'];
    const isLeaf = leafTypes.includes(params.propertyType);
  
    const plan = this.prisma.db.sql.public.property
      .insert([
        {
          name: params.name,
          propertyType: params.propertyType,
          countryId: params.countryId,
          stateId: params.stateId,
          placeId: params.placeId ?? null,
          address: params.address ?? null,
          unitIdentifier: params.unitIdentifier,
          isProvisional: false,
          isSetupComplete: isLeaf,
          createdByUserId: params.userId,
        },
      ])
      .returning('id')
      .build();
  
    const inserted = (await this.prisma.db.runtime().query(plan)) as Array<{ id: string }>;
    const childId = inserted[0]?.id;
    if (!childId) throw new Error('Failed to create child unit');
  
    await this.prisma.db.orm.public.PropertyRelationship.create({
      parentPropertyId: params.parentPropertyId,
      childPropertyId: childId,
      relationshipType: 'CONTAINS',
    });
  }

  async findLandlordPropertyIds(userId: string): Promise<string[]> {
    const rows = (await this.prisma.db.orm.public.UserPropertyRelationship
      .where({ userId, relationshipType: 'LANDLORD' })
      .all()) as Array<{ propertyId: string }>;
  
    const propertyIds = rows.map((r) => r.propertyId);
    if (propertyIds.length === 0) return [];
  
    const active = (await this.prisma.db.orm.public.Property
      .where((p: any) => p.id.in(propertyIds))
      .where((p: any) => p.archivedAt.isNull())
      .all()) as Array<{ id: string }>;
  
    return active.map((p) => p.id);
  }

  async findUnitChildIds(parentPropertyId: string): Promise<string[]> {
    const rows = (await this.prisma.db.orm.public.PropertyRelationship
      .where({ parentPropertyId })
      .all()) as Array<{ childPropertyId: string }>;
    return rows.map((r) => r.childPropertyId);
  }

  async findActiveTenantsByUnitIds(unitIds: string[]): Promise<Set<string>> {
    if (unitIds.length === 0) return new Set();
    const rows = (await this.prisma.db.orm.public.UserPropertyRelationship
      .where((r: any) => r.propertyId.in(unitIds))
      .where({ relationshipType: 'TENANT' })
      .all()) as Array<{ propertyId: string; endsAt: unknown }>;

    const now = Temporal.Now.instant();
    const active = new Set<string>();
    for (const row of rows) {
      const endsAt = row.endsAt;
      if (!endsAt) {
        active.add(row.propertyId);
      } else if (typeof endsAt === 'string') {
        if (Temporal.Instant.compare(Temporal.Instant.from(endsAt), now) > 0) {
          active.add(row.propertyId);
        }
      }
    }
    return active;
  }

  async findVerificationStatusForRelationship(relationshipId: string): Promise<string> {
    const row = (await this.prisma.db.orm.public.RelationshipVerification
      .where({ relationshipId })
      .first()) as { status: string } | null;
    return row?.status ?? 'ABSENT';
  }

  async findRelationshipByUserAndProperty(
    userId: string,
    propertyId: string,
  ): Promise<{ id: string } | null> {
    return this.prisma.db.orm.public.UserPropertyRelationship
      .where({ userId, propertyId, relationshipType: 'LANDLORD' })
      .first() as Promise<{ id: string } | null>;
  }

  async markSetupComplete(propertyId: string): Promise<void> {
    await this.prisma.db.orm.public.Property
      .where({ id: propertyId })
      .update({
        isSetupComplete: true,
        pendingUnitSpecs: null,
      });
  }
  
  async savePendingUnitSpecs(
    propertyId: string,
    specs: Array<{ type: string; count: number; prefix: string; startNumber?: number }>,
  ): Promise<void> {
    await this.prisma.db.orm.public.Property
      .where({ id: propertyId })
      .update({ pendingUnitSpecs: specs });
  }
  
  async updateBasicFields(
    propertyId: string,
    data: {
      name?: string;
      propertyType?: string;
      countryId?: string;
      stateId?: string;
      placeId?: string;
      address?: string;
      street?: string;
      houseNumber?: string;
      unitIdentifier?: string;
      landmark?: string;
    },
  ): Promise<void> {
    const patch: Record<string, unknown> = {};
    if (data.name !== undefined) patch.name = data.name;
    if (data.propertyType !== undefined) patch.propertyType = data.propertyType;
    if (data.countryId !== undefined) patch.countryId = data.countryId;
    if (data.stateId !== undefined) patch.stateId = data.stateId;
    if (data.placeId !== undefined) patch.placeId = data.placeId;
    if (data.address !== undefined) patch.address = data.address;
    if (data.street !== undefined) patch.street = data.street;
    if (data.houseNumber !== undefined) patch.houseNumber = data.houseNumber;
    if (data.unitIdentifier !== undefined) patch.unitIdentifier = data.unitIdentifier;
    if (data.landmark !== undefined) patch.landmark = data.landmark;
  
    if (Object.keys(patch).length === 0) return;
  
    await this.prisma.db.orm.public.Property
      .where({ id: propertyId })
      .update(patch);
  }

  async archiveProperty(propertyId: string): Promise<void> {
    await this.prisma.db.orm.public.Property
      .where({ id: propertyId })
      .update({ archivedAt: Temporal.Now.instant() });
  }
  
  async deleteIncompleteProperty(
    propertyId: string,
    relationshipId: string,
  ): Promise<void> {
    // Delete verification first (FK)
    await this.prisma.db.orm.public.RelationshipVerification
      .where({ relationshipId })
      .deleteAll();
  
    // Delete the landlord relationship
    await this.prisma.db.orm.public.UserPropertyRelationship
      .where({ id: relationshipId })
      .delete();
  
    // Delete the property itself
    await this.prisma.db.orm.public.Property
      .where({ id: propertyId })
      .delete();
  }
  
  async hasActiveTenants(unitIds: string[]): Promise<boolean> {
    if (unitIds.length === 0) return false;
    const active = await this.findActiveTenantsByUnitIds(unitIds);
    return active.size > 0;
  }
  
  async hasListings(propertyId: string): Promise<boolean> {
    const listing = await this.prisma.db.orm.public.Listing
      .where({ propertyId })
      .first();
    return listing !== null;
  }

  async userOwnsPropertyOrAncestor(
    userId: string,
    propertyId: string,
  ): Promise<boolean> {
    let currentId: string | null = propertyId;
    const visited = new Set<string>();
  
    while (currentId && !visited.has(currentId)) {
      visited.add(currentId);
  
      const relationship = await this.prisma.db.orm.public.UserPropertyRelationship
        .where({ userId, propertyId: currentId, relationshipType: 'LANDLORD' })
        .first();
      if (relationship) return true;
  
      const parentLink = (await this.prisma.db.orm.public.PropertyRelationship
        .where({ childPropertyId: currentId })
        .first()) as { parentPropertyId: string } | null;
      currentId = parentLink?.parentPropertyId ?? null;
    }
  
    return false;
  }
}


