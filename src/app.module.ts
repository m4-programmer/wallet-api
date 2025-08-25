import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CustomersModule } from './customers/customers.module';
import { TransactionsModule } from './transactions/transactions.module';
import { Customer } from './customers/customer.entity';
import { Transaction } from './transactions/transaction.entity';
import { IdempotencyKey } from './transactions/idempotency-key.entity';
import { ApiKeyGuard } from './common/guards/api-key.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'sqlite',
        database: process.env.DATABASE_PATH || './data.sqlite',
        entities: [Customer, Transaction, IdempotencyKey],
        synchronize: true, // For demo/assessment simplicity. Use migrations in prod.
        logging: false
      }),
    }),
    CustomersModule,
    TransactionsModule,
  ],
  providers: [ApiKeyGuard],
})
export class AppModule {}
