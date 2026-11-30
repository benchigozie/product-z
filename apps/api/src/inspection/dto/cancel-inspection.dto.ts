import { IsOptional, IsString } from 'class-validator';

export class CancelInspectionDto {
  @IsOptional() @IsString() reason?: string;
}