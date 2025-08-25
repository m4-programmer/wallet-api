import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Transaction } from './transaction.entity';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { Customer } from '../customers/customer.entity';
import { TransactionStatus, TransactionType } from '../shared/enums';
import { IdempotencyKey } from './idempotency-key.entity';

interface ListOptions {
  limit?: number;
  offset?: number;
  type?: 'CREDIT' | 'DEBIT';
  status?: 'SUCCESS' | 'FAILED';
}

@Injectable()
export class TransactionsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Transaction)
    private readonly txRepo: Repository<Transaction>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(IdempotencyKey)
    private readonly idemRepo: Repository<IdempotencyKey>,
  ) {}

  async listForCustomer(customerId: string, opts: ListOptions) {
    const customer = await this.customerRepo.findOne({ where: { id: customerId } });
    if (!customer) throw new NotFoundException('Customer not found');

    const qb = this.txRepo
      .createQueryBuilder('tx')
      .where('tx.customerId = :customerId', { customerId })
      .orderBy('tx.created_at', 'DESC')
      .limit(opts.limit ?? 50)
      .offset(opts.offset ?? 0);

    if (opts.type) qb.andWhere('tx.type = :type', { type: opts.type });
    if (opts.status) qb.andWhere('tx.status = :status', { status: opts.status });

    const items = await qb.getMany();
    return { count: items.length, items };
  }

  async create(dto: CreateTransactionDto): Promise<Transaction> {
    // Quick path: if a transaction already exists with this externalId, return it
    const existing = await this.txRepo.findOne({ where: { externalId: dto.externalId } });
    if (existing) return existing;

    const customer = await this.customerRepo.findOne({ where: { id: dto.customerId } });
    if (!customer) throw new NotFoundException('Customer not found');

    const amountAbs = Math.trunc(Math.abs(dto.amount));
    const signedAmount = dto.type === TransactionType.DEBIT ? -amountAbs : amountAbs;

    // Use a short transaction that claims the idempotency key, then performs balance mutation + record insert atomically.
    return this.dataSource.transaction(async (manager) => {
      // 1) Claim idempotency key
      try {
        const claim = manager.create(IdempotencyKey, { key: dto.externalId });
        await manager.save(IdempotencyKey, claim);
      } catch (err) {
        // Someone else already processed (unique violation) -> return the existing tx
        const already = await manager.findOne(Transaction, { where: { externalId: dto.externalId } });
        if (already) return already;
        // If not found, it might be a race; fall-through to continue (rare)
      }

      // Refresh customer within transaction
      const customerRow = await manager.findOne(Customer, { where: { id: customer.id } });
      if (!customerRow) throw new NotFoundException('Customer not found');

      let status: TransactionStatus = TransactionStatus.SUCCESS;

      if (dto.type === TransactionType.DEBIT) {
        // Atomic conditional update: only deduct when sufficient balance
        const res = await manager
          .createQueryBuilder()
          .update(Customer)
          .set({ walletBalance: () => 'wallet_balance - :amt' })
          .where('id = :id AND wallet_balance >= :amt', { id: customerRow.id, amt: amountAbs })
          .execute();

        if (res.affected !== 1) {
          // Insufficient funds
          status = TransactionStatus.FAILED;
        }
      } else {
        // CREDIT: always increase balance
        await manager
          .createQueryBuilder()
          .update(Customer)
          .set({ walletBalance: () => 'wallet_balance + :amt' })
          .where('id = :id', { id: customerRow.id, amt: amountAbs })
          .setParameters({ amt: amountAbs })
          .execute();
      }

      // For FAILED debit, we do NOT change balance (already ensured above)

      const entity = manager.create(Transaction, {
        externalId: dto.externalId,
        customer: { id: customerRow.id } as any,
        amount: dto.type === TransactionType.DEBIT ? -amountAbs : amountAbs,
        type: dto.type,
        status,
      });

      try {
        const saved = await manager.save(Transaction, entity);
        return saved;
      } catch (e: any) {
        // Unique violation on externalId -> return existing
        const dup = await manager.findOne(Transaction, { where: { externalId: dto.externalId } });
        if (dup) return dup;
        throw e;
      }
    });
  }
}
