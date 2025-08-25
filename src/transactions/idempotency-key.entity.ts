import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('idempotency_keys')
export class IdempotencyKey {
  @PrimaryColumn({ name: 'key', type: 'text' })
  key: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
