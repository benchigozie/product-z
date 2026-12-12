import { Injectable, NotFoundException } from '@nestjs/common';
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

  async create(data: CreatePropertyDto ) {
    return this.propertyRepository.create(data);
  }

  async findById(id: string) : Promise<PropertyResult> {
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

  async createForLandlord(
    userId: string,
    dto: CreatePropertyDto,
  ): Promise<PropertyResult> {
    // 1. Create parent property + relationship + verification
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
  
    // 2. If units requested, create children
    if (dto.units && dto.units.count > 0) {
      const prefix = dto.units.prefix ?? 'Unit';
      for (let i = 1; i <= dto.units.count; i++) {
        await this.propertyRepository.createChildUnit({
          parentPropertyId: propertyId,
          userId,
          name: `${prefix} ${i}`,
          propertyType: dto.units.type,
          countryId: dto.countryId,
          stateId: dto.stateId,
          placeId: dto.placeId,
          address: dto.address,
          unitIdentifier: `${prefix} ${i}`,
        });
      }
    }
  
    return this.findById(propertyId);
  }
  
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
}












