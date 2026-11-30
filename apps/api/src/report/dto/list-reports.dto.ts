import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';

export class ListReportsDto {
  @IsOptional()
  @IsEnum(['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'])
  status?: 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';

  @IsOptional()
  @IsEnum(['LISTING', 'AGENT', 'PROPERTY', 'USER'])
  targetType?: 'LISTING' | 'AGENT' | 'PROPERTY' | 'USER';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}