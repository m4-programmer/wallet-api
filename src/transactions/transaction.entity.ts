import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Customer } from '../customers/customer.entity';
import { TransactionStatus, TransactionType } from '../shared/enums';

@Entity('transactions')
@Index(['externalId'], { unique: true })
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Client-supplied idempotency identifier
  @Column({ name: 'external_id', unique: true })
  externalId: string;

  @ManyToOne(() => Customer, (c) => c.transactions, { eager: true })
  customer: Customer;

  // Signed amount in cents (credit=positive, debit=negative)
  @Column({ type: 'integer' })
  amount: number;

  @Column({ type: 'text' })
  type: TransactionType;

  @Column({ type: 'text' })
  status: TransactionStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
