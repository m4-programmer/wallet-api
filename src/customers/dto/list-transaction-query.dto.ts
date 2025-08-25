import { Type } from "class-transformer";
import { IsOptional, IsEnum,IsInt } from "class-validator";
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ListOptionsDto {
  
  @ApiPropertyOptional({ description: 'Type of transactions you want' })
  @IsOptional()
  @IsEnum(['CREDIT', 'DEBIT'])
  type?: 'CREDIT' | 'DEBIT';

  @IsOptional()
  @IsEnum(['SUCCESS', 'FAILED'])
  status?: 'SUCCESS' | 'FAILED';

  @ApiPropertyOptional({ description: 'Number of records to fetch (default: 10)' })
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  limit?: number;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  offset?: number;
}
