import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Check,
} from 'typeorm';
import type { DocumentRequest } from '../../document-requests/entities/document-request.entity.js';
import type { User } from '../../users/entities/user.entity.js';

@Entity('request_status_history')
@Check(
  'chk_previous_status',
  "previous_status IS NULL OR previous_status IN ('Pending', 'Processing', 'Approved', 'Released')",
)
@Check(
  'chk_new_status',
  "new_status IN ('Pending', 'Processing', 'Approved', 'Released')",
)
export class RequestStatusHistory {
  @PrimaryGeneratedColumn({
    name: 'history_id',
    type: 'int',
    unsigned: true,
  })
  historyId: number;

  @Column({
    name: 'request_id',
    type: 'int',
    unsigned: true,
    nullable: false,
  })
  requestId: number;

  @ManyToOne('DocumentRequest', (request: DocumentRequest) => request.statusHistories, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'request_id' })
  documentRequest: DocumentRequest;

  @Column({
    name: 'updated_by_user_id',
    type: 'int',
    unsigned: true,
    nullable: false,
  })
  updatedByUserId: number;

  @ManyToOne('User', (user: User) => user.statusHistories, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'updated_by_user_id' })
  updatedByUser: User;

  @Column({
    name: 'previous_status',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  previousStatus: string | null;

  @Column({
    name: 'new_status',
    type: 'varchar',
    length: 20,
    nullable: false,
  })
  newStatus: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  remarks: string | null;

  @CreateDateColumn({
    name: 'updated_at',
    type: 'datetime',
    nullable: false,
  })
  updatedAt: Date;
}
