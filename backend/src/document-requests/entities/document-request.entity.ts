import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Check,
  OneToMany,
} from 'typeorm';
import type { User } from '../../users/entities/user.entity.js';
import type { DocumentType } from '../../document-types/entities/document-type.entity.js';
import { RequestStatus } from '../../common/enums/request-status.enum.js';
import type { RequestStatusHistory } from '../../request-status-history/entities/request-status-history.entity.js';
import type { Notification } from '../../notifications/entities/notification.entity.js';

@Entity('document_requests')
@Check(
  'chk_request_status',
  "status IN ('Pending', 'Processing', 'Approved', 'Released', 'Expired')",
)
export class DocumentRequest {
  @PrimaryGeneratedColumn({
    name: 'request_id',
    type: 'int',
    unsigned: true,
  })
  requestId: number;

  @Column({
    name: 'user_id',
    type: 'int',
    unsigned: true,
    nullable: false,
  })
  userId: number;

  @ManyToOne('User', (user: User) => user.documentRequests, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({
    name: 'document_type_id',
    type: 'int',
    unsigned: true,
    nullable: false,
  })
  documentTypeId: number;

  @ManyToOne('DocumentType', (docType: DocumentType) => docType.documentRequests, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'document_type_id' })
  documentType: DocumentType;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
  })
  purpose: string;

  @CreateDateColumn({
    name: 'request_date',
    type: 'datetime',
    nullable: false,
  })
  requestDate: Date;

  @Column({
    type: 'varchar',
    length: 20,
    default: RequestStatus.PENDING,
    nullable: false,
  })
  status: RequestStatus;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  remarks: string | null;

  @OneToMany('RequestStatusHistory', (history: RequestStatusHistory) => history.documentRequest)
  statusHistories: RequestStatusHistory[];

  @OneToMany('Notification', (notification: Notification) => notification.documentRequest)
  notifications: Notification[];
}
