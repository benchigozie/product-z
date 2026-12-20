import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';

import { PropertyRepository } from './property.repository.js';
import { CreatePropertyDto } from './dto/create-property.dto.js';
import type {
  OwnedPropertyListResult,
  OwnedPropertyResult,
  PropertyResult,
} from './types/property-result.type.js';

@Injectable()
export class PropertyService {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async findAll() {
    return this.propertyRepository.findAll();
  }

  async create(data: CreatePropertyDto) {
    return this.propertyRepository.create(data);
  }

  async findById(id: string): Promise<PropertyResult> {
    const property = await this.propertyRepository.findById(id);
    if (!property) {
      throw new NotFoundException(`Property not found`);
    }
    return property;
  }

  async findByPlaceId(placeId: string) {
    const property = this.propertyRepository.findByPlaceId(placeId);
    if (!property) {
      throw new NotFoundException(`Property not found`);
    }
    return property;
  }

  // ---------- Landlord creation ----------

  async createForLandlord(
    userId: string,
    dto: CreatePropertyDto,
  ): Promise<PropertyResult> {
    const completeSetup = dto.completeSetup !== false;
  
    const { propertyId } = await this.propertyRepository.createWithLandlord({
      userId,
      propertyType: dto.propertyType,
      countryId: dto.countryId,
      stateId: dto.stateId,
      placeId: dto.placeId,
      name: dto.name,
      address: dto.address,
      street: dto.street,
      houseNumber: dto.houseNumber,
      unitIdentifier: dto.unitIdentifier,
      landmark: dto.landmark,
      latitude: dto.latitude,
      longitude: dto.longitude,
    });
  
    if (completeSetup && dto.units && dto.units.length > 0) {
      await this.createUnitsForProperty(userId, propertyId, dto, dto.propertyType);
      await this.propertyRepository.markSetupComplete(propertyId);
    } else if (dto.units && dto.units.length > 0) {
      // Save pending specs for resume
      await this.propertyRepository.savePendingUnitSpecs(
        propertyId,
        dto.units.map((s) => ({
          type: s.type,
          count: s.count,
          prefix: s.prefix,
          startNumber: s.startNumber ?? 1,
        })),
      );
    } else if (completeSetup) {
      await this.propertyRepository.markSetupComplete(propertyId);
    }
  
    return this.findById(propertyId);
  }

  private async createUnitsForProperty(
    userId: string,
    parentId: string,
    dto: CreatePropertyDto,
    parentType: string,
  ): Promise<void> {
    if (!dto.units) return;
  
    // Compound children are always BUILDING. Building children use the spec types.
    if (parentType === 'COMPOUND') {
      // One BUILDING per unit spec count — the spec's prefix/type overridden
      // For compound, specs should have type BUILDING. Sum counts across specs.
      const totalBuildings = dto.units.reduce((sum, s) => sum + s.count, 0);
      const prefix = dto.units[0]?.prefix || 'Building';
      const start = dto.units[0]?.startNumber ?? 1;
      for (let i = 0; i < totalBuildings; i++) {
        await this.propertyRepository.createChildUnit({
          parentPropertyId: parentId,
          userId,
          name: `${prefix} ${start + i}`,
          propertyType: 'BUILDING',
          countryId: dto.countryId,
          stateId: dto.stateId,
          placeId: dto.placeId,
          address: dto.address,
          unitIdentifier: `${prefix} ${start + i}`,
        });
      }
      return;
    }
  
    // Building: multiple specs (e.g. 4 apartments + 2 shops)
    for (const spec of dto.units) {
      const start = spec.startNumber ?? 1;
      for (let i = 0; i < spec.count; i++) {
        const name = `${spec.prefix} ${start + i}`;
        await this.propertyRepository.createChildUnit({
          parentPropertyId: parentId,
          userId,
          name,
          propertyType: spec.type,
          countryId: dto.countryId,
          stateId: dto.stateId,
          placeId: dto.placeId,
          address: dto.address,
          unitIdentifier: name,
        });
      }
    }
  }
  
 
  async resumeSetup(
    userId: string,
    propertyId: string,
    dto: CreatePropertyDto,
  ): Promise<PropertyResult> {
    // 1. Ownership — user must own the property or an ancestor (e.g. the compound)
    const owns = await this.propertyRepository.userOwnsPropertyOrAncestor(
      userId,
      propertyId,
    );
    if (!owns) {
      throw new ForbiddenException('You do not own this property');
    }
  
    // 2. Existence
    const property = await this.propertyRepository.findById(propertyId);
    if (!property) {
      throw new NotFoundException('Property not found');
    }
  
    // 3. Update basic fields
    await this.propertyRepository.updateBasicFields(propertyId, {
      name: dto.name,
      propertyType: dto.propertyType,
      countryId: dto.countryId,
      stateId: dto.stateId,
      placeId: dto.placeId,
      address: dto.address,
      street: dto.street,
      houseNumber: dto.houseNumber,
      unitIdentifier: dto.unitIdentifier,
      landmark: dto.landmark,
    });
  
    // 4. Append units if provided
    if (dto.units && dto.units.length > 0) {
      await this.createUnitsForProperty(userId, propertyId, dto, dto.propertyType);
    }
  
    // 5. Mark complete
    await this.propertyRepository.markSetupComplete(propertyId);
  
    return this.findById(propertyId);
  } 

 

  // ---------- Landlord listing ----------

  async listMine(userId: string): Promise<OwnedPropertyListResult> {
    const propertyIds = await this.propertyRepository.findLandlordPropertyIds(userId);
    if (propertyIds.length === 0) return [];

    const result: OwnedPropertyListResult = [];

    for (const propertyId of propertyIds) {
      const property = await this.propertyRepository.findById(propertyId);
      if (!property) continue;

      const childIds = await this.propertyRepository.findUnitChildIds(propertyId);
      const unitIds = childIds.length > 0 ? childIds : [propertyId];

      const activeTenants = await this.propertyRepository.findActiveTenantsByUnitIds(unitIds);
      const relationship = await this.propertyRepository.findRelationshipByUserAndProperty(
        userId,
        propertyId,
      );

      const verificationStatus = relationship
        ? await this.propertyRepository.findVerificationStatusForRelationship(relationship.id)
        : 'ABSENT';

      result.push({
        ...property,
        unitCount: unitIds.length,
        occupiedCount: activeTenants.size,
        availableCount: unitIds.length - activeTenants.size,
        verificationStatus: verificationStatus as OwnedPropertyResult['verificationStatus'],
        hasUnits: childIds.length > 0,
      });
    }

    return result;
  }

  async deleteIncompleteProperty(
    userId: string,
    propertyId: string,
  ): Promise<{ success: boolean }> {
    // 1. Ownership check
    const relationship = await this.propertyRepository.findRelationshipByUserAndProperty(
      userId,
      propertyId,
    );
    if (!relationship) {
      throw new ForbiddenException('You do not own this property');
    }
  
    // 2. Existence
    const property = await this.propertyRepository.findById(propertyId);
    if (!property) {
      throw new NotFoundException('Property not found');
    }
  
    // 3. Must be incomplete
    if ((property as any).isSetupComplete) {
      throw new ConflictException(
        'Completed properties cannot be deleted. Archive them instead.',
      );
    }
  
    // 4. No children (shouldn't exist for incomplete properties, but check anyway)
    const children = await this.propertyRepository.findUnitChildIds(propertyId);
    if (children.length > 0) {
      throw new ConflictException(
        'Property has children — cannot delete. Complete or archive instead.',
      );
    }
  
    // 5. No listings (same — incomplete shouldn't have any, but defensive)
    const hasListings = await this.propertyRepository.hasListings(propertyId);
    if (hasListings) {
      throw new ConflictException(
        'Property has listings — cannot delete. Archive instead.',
      );
    }
  
    // 6. No active tenants
    const hasTenants = await this.propertyRepository.hasActiveTenants([propertyId]);
    if (hasTenants) {
      throw new ConflictException(
        'Property has active tenants — cannot delete.',
      );
    }
  
    await this.propertyRepository.deleteIncompleteProperty(
      propertyId,
      relationship.id,
    );
  
    return { success: true };
  }
  
  async archiveProperty(
    userId: string,
    propertyId: string,
  ): Promise<{ success: boolean }> {
    // 1. Ownership check
    const relationship = await this.propertyRepository.findRelationshipByUserAndProperty(
      userId,
      propertyId,
    );
    if (!relationship) {
      throw new ForbiddenException('You do not own this property');
    }
  
    // 2. Existence
    const property = await this.propertyRepository.findById(propertyId);
    if (!property) {
      throw new NotFoundException('Property not found');
    }
  
    // 3. Must be complete
    if (!(property as any).isSetupComplete) {
      throw new ConflictException(
        'Incomplete properties cannot be archived. Delete them instead.',
      );
    }
  
    // 4. Already archived?
    if ((property as any).archivedAt) {
      throw new ConflictException('Property is already archived');
    }
  
    // 5. No active tenants
    const children = await this.propertyRepository.findUnitChildIds(propertyId);
    const unitIds = children.length > 0 ? children : [propertyId];
    const hasTenants = await this.propertyRepository.hasActiveTenants(unitIds);
    if (hasTenants) {
      throw new ConflictException(
        'Property has active tenants — end all tenancies before archiving.',
      );
    }
  
    await this.propertyRepository.archiveProperty(propertyId);
    return { success: true };
  }

  async listChildren(userId: string, propertyId: string) {
    const relationship = await this.propertyRepository.findRelationshipByUserAndProperty(
      userId,
      propertyId,
    );
    if (!relationship) throw new ForbiddenException('You do not own this property');
  
    const children = await this.propertyRepository.findUnitChildIds(propertyId);
    const result = [];
  
    for (const childId of children) {
      const child = await this.propertyRepository.findById(childId);
      if (!child) continue;
      const grandchildren = await this.propertyRepository.findUnitChildIds(childId);
      result.push({
        ...child,
        childCount: grandchildren.length,
      });
    }
  
    return result;
  }
}