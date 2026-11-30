import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateReportDto {
  @IsEnum(['LISTING', 'AGENT', 'PROPERTY', 'USER'])
  targetType!: 'LISTING' | 'AGENT' | 'PROPERTY' | 'USER';

  @IsString()
  @MinLength(1)
  targetId!: string;

  @IsEnum([
    'MISREPRESENTATION',
    'FRAUD',
    'SPAM',
    'INAPPROPRIATE_CONTENT',
    'DUPLICATE_LISTING',
    'OTHER',
  ])
  reason!:
    | 'MISREPRESENTATION'
    | 'FRAUD'
    | 'SPAM'
    | 'INAPPROPRIATE_CONTENT'
    | 'DUPLICATE_LISTING'
    | 'OTHER';

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  details?: string;
}