import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn, Index } from 'typeorm';
import { Transaction } from '../transactions/transaction.entity';

@Entity('customers')
export class Customer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 120 })
  @Index()
  name: string;

  @Column({ unique: true })
  @Index({ unique: true })
  email: string;

  // Stored in cents (integer) to avoid floating point issues
  @Column({ name: 'wallet_balance', type: 'integer', default: 0 })
  walletBalance: number;

  @OneToMany(() => Transaction, (tx) => tx.customer)
  transactions: Transaction[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
