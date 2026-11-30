import { IsISO8601, IsString } from 'class-validator';

export class BookInspectionDto {
  @IsString()
  listingId!: string;

  @IsISO8601()
  scheduledAt!: string;
}