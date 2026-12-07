import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Check,
} from 'typeorm';
import type { DocumentRequest } from '../../document-requests/entities/document-request.entity.js';
import type { User } from '../../users/entities/user.entity.js';
import { Channel } from '../../common/enums/channel.enum.js';

@Entity('notifications')
@Check('chk_notification_channel', "channel IN ('Email', 'SMS')")
export class Notification {
  @PrimaryGeneratedColumn({
    name: 'notification_id',
    type: 'int',
    unsigned: true,
  })
  notificationId: number;

  @Column({
    name: 'request_id',
    type: 'int',
    unsigned: true,
    nullable: false,
  })
  requestId: number;

  @ManyToOne('DocumentRequest', (request: DocumentRequest) => request.notifications, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'request_id' })
  documentRequest: DocumentRequest;

  @Column({
    name: 'user_id',
    type: 'int',
    unsigned: true,
    nullable: false,
  })
  userId: number;

  @ManyToOne('User', (user: User) => user.notifications, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({
    type: 'varchar',
    length: 10,
    nullable: false,
    default: Channel.EMAIL,
  })
  channel: Channel;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
  })
  message: string;

  @Column({
    name: 'sent_at',
    type: 'datetime',
    nullable: true,
  })
  sentAt: Date | null;

  @Column({
    name: 'is_read',
    type: 'boolean',
    default: false,
    nullable: false,
  })
  isRead: boolean;
}
