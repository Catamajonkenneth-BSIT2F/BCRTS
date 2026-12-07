import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DocumentType } from './entities/document-type.entity.js';

@Injectable()
export class DocumentTypesRepository {
  constructor(
    @InjectRepository(DocumentType)
    private readonly repository: Repository<DocumentType>,
  ) {}

  findAll(availableOnly = false) {
    if (availableOnly) {
      return this.repository.find({ where: { isAvailable: true } });
    }
    return this.repository.find();
  }

  findOne(id: number) {
    return this.repository.findOne({ where: { documentTypeId: id } });
  }

  findByName(documentName: string) {
    return this.repository.findOne({ where: { documentName } });
  }

  create(data: Partial<DocumentType>) {
    return this.repository.create(data);
  }

  save(docType: DocumentType) {
    return this.repository.save(docType);
  }

  async update(id: number, data: Partial<DocumentType>) {
    await this.repository.update(id, data);
    return this.findOne(id);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }
}
