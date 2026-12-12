import type { FieldInputTypes } from '../../prisma/contract.d';

import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  ValidateNested,
  Min,
} from 'class-validator';

import { PROPERTY_TYPES } from '../property-types.js';

type PropertyType = FieldInputTypes['public']['Property']['propertyType'];

export class UnitSpecDto {
  @IsInt()
  @Min(1)
  count!: number;

  @IsEnum(['APARTMENT', 'UNIT', 'SHOP', 'OFFICE'])
  type!: 'APARTMENT' | 'UNIT' | 'SHOP' | 'OFFICE';

  @IsOptional()
  @IsString()
  prefix?: string;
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

  @IsOptional()
  @IsString()
  placeId?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  street?: string;

  @IsOptional()
  @IsString()
  houseNumber?: string;

  @IsOptional()
  @IsString()
  unitIdentifier?: string;

  @IsOptional()
  @IsString()
  landmark?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => UnitSpecDto)
  units?: UnitSpecDto;
}