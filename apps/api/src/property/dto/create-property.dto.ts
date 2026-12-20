import type { FieldInputTypes } from '../../prisma/contract.d';

import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

import { PROPERTY_TYPES } from '../property-types.js';

type PropertyType = FieldInputTypes['public']['Property']['propertyType'];

export class UnitSpecDto {
  @IsIn(['APARTMENT', 'UNIT', 'SHOP', 'OFFICE', 'HOUSE', 'BUILDING'])
  type!:
    | 'APARTMENT' | 'UNIT' | 'SHOP' | 'OFFICE' | 'HOUSE' | 'BUILDING';

  @IsInt()
  @Min(1)
  count!: number;

  @IsString()
  @IsNotEmpty()
  prefix!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  startNumber?: number;
}

export class CreatePropertyDto {
  @IsIn(PROPERTY_TYPES)
  propertyType!: PropertyType;

  @IsString()
  @IsNotEmpty()
  countryId!: string;

  @IsString()
  @IsNotEmpty()
  stateId!: string;

  @IsOptional() @IsString() placeId?: string;
  @IsOptional() @IsString() @IsNotEmpty() name?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() street?: string;
  @IsOptional() @IsString() houseNumber?: string;
  @IsOptional() @IsString() unitIdentifier?: string;
  @IsOptional() @IsString() landmark?: string;
  @IsOptional() @IsNumber() latitude?: number;
  @IsOptional() @IsNumber() longitude?: number;

  @IsOptional()
  @IsBoolean()
  completeSetup?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UnitSpecDto)
  units?: UnitSpecDto[];
}