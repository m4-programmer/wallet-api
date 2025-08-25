import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';
import { Transaction } from './transaction.entity';
import { Customer } from '../customers/customer.entity';
import { IdempotencyKey } from './idempotency-key.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction, Customer, IdempotencyKey])],
  controllers: [TransactionsController],
  providers: [TransactionsService],
  exports: [TransactionsService],
})
export class TransactionsModule {}
