import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Check,
  OneToMany,
} from 'typeorm';
import { Role } from '../../common/enums/role.enum.js';
import type { DocumentRequest } from '../../document-requests/entities/document-request.entity.js';
import type { RequestStatusHistory } from '../../request-status-history/entities/request-status-history.entity.js';
import type { Notification } from '../../notifications/entities/notification.entity.js';

@Entity('users')
@Check('chk_user_role', "role IN ('Resident', 'Staff', 'Admin')")
export class User {
  @PrimaryGeneratedColumn({
    name: 'user_id',
    type: 'int',
    unsigned: true,
  })
  userId: number;

  @Column({
    name: 'full_name',
    type: 'varchar',
    length: 100,
    nullable: false,
  })
  fullName: string;

  @Column({
    type: 'varchar',
    length: 150,
    unique: true,
    nullable: false,
  })
  email: string;

  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    nullable: false,
    select: false,
  })
  passwordHash: string;

  @Column({
    type: 'varchar',
    length: 20,
    nullable: false,
    default: Role.RESIDENT,
  })
  role: Role;

  @Column({
    name: 'contact_number',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  contactNumber: string | null;

  @Column({
    name: 'birth_date',
    type: 'date',
    nullable: true,
  })
  birthDate: string | null;

  @Column({
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  address: string | null;

  @Column({
    type: 'boolean',
    default: false,
    nullable: false,
  })
  verified: boolean;

  @Column({
    name: 'verified_by',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  verifiedBy: number | null;

  @Column({
    name: 'verified_at',
    type: 'datetime',
    nullable: true,
  })
  verifiedAt: Date | null;

  @Column({
    type: 'int',
    unsigned: true,
    default: 0,
    nullable: false,
  })
  strikes: number;

  @CreateDateColumn({
    name: 'created_at',
    type: 'datetime',
    nullable: false,
  })
  createdAt: Date;

  @OneToMany('DocumentRequest', (request: DocumentRequest) => request.user)
  documentRequests: DocumentRequest[];

  @OneToMany('RequestStatusHistory', (history: RequestStatusHistory) => history.updatedByUser)
  statusHistories: RequestStatusHistory[];

  @OneToMany('Notification', (notification: Notification) => notification.user)
  notifications: Notification[];
}
