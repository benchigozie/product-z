import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CompleteInspectionDto {
  @IsOptional() @IsInt() @Min(1) @Max(5) agentRating?: number;
  @IsOptional() @IsString() agentText?: string;
  @IsOptional() @IsInt() @Min(1) @Max(5) propertyRating?: number;
  @IsOptional() @IsString() propertyText?: string;
}