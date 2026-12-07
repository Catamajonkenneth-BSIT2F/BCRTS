import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
} from 'typeorm';
import type { DocumentRequest } from '../../document-requests/entities/document-request.entity.js';

@Entity('document_types')
export class DocumentType {
  @PrimaryGeneratedColumn({
    name: 'document_type_id',
    type: 'int',
    unsigned: true,
  })
  documentTypeId: number;

  @Column({
    name: 'document_name',
    type: 'varchar',
    length: 100,
    unique: true,
    nullable: false,
  })
  documentName: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  description: string | null;

  @Column({
    name: 'is_available',
    type: 'boolean',
    default: true,
    nullable: false,
  })
  isAvailable: boolean;

  @OneToMany('DocumentRequest', (request: DocumentRequest) => request.documentType)
  documentRequests: DocumentRequest[];
}
