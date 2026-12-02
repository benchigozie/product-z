import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

const PROPERTY_TYPES = [
  'ESTATE',
  'COMPOUND',
  'BUILDING',
  'HOUSE',
  'APARTMENT',
  'HOSTEL',
  'UNIT',
  'SHOP',
  'OFFICE',
  'WAREHOUSE',
  'LAND',
] as const;

export type PropertyTypeLiteral = (typeof PROPERTY_TYPES)[number];

export class BrowseListingsDto {
  @IsOptional() @IsString() stateId?: string;
  @IsOptional() @IsString() placeId?: string;
  @IsOptional() @IsEnum(['RENT', 'SALE']) kind?: 'RENT' | 'SALE';

  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') return undefined;
    if (Array.isArray(value)) return value;
    // Accept comma-separated: "APARTMENT,DUPLEX"
    return String(value)
      .split(',')
      .map((v) => v.trim())
      .filter((v) => v.length > 0);
  })
  @IsArray()
  @IsEnum(PROPERTY_TYPES, { each: true })
  propertyType?: PropertyTypeLiteral[];

  @IsOptional() @Type(() => Number) @IsInt() @Min(0) bedrooms?: number;
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsEnum(['newest']) sort?: 'newest';
  @IsOptional() @IsString() cursor?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit?: number;

  @IsOptional() @Type(() => Number) @IsInt() @Min(0) minPriceNaira?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) maxPriceNaira?: number;
}