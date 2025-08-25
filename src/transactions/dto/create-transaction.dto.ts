import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsPositive, IsString, IsUUID } from 'class-validator';
import { TransactionType } from '../../shared/enums';

export class CreateTransactionDto {
  @ApiProperty({ description: 'Client-generated idempotency key', example: 'txn_9cf0ee92-7b1f-4b3a-8f6e-6c8a1dcf21a4' })
  @IsString()
  @IsNotEmpty()
  externalId: string;

  @ApiProperty({ description: 'Customer ID (UUID)' })
  @IsUUID()
  customerId: string;

  @ApiProperty({ description: 'Amount in cents (positive integer). Will be negated for DEBIT internally.', example: 5000 })
  @IsPositive()
  amount: number;

  @ApiProperty({ enum: TransactionType, example: TransactionType.CREDIT })
  @IsEnum(TransactionType)
  type: TransactionType;
}
