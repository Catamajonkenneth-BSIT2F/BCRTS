import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { DocumentTypesRepository } from './document-types.repository.js';
import { CreateDocumentTypeDto } from './dto/create-document-type.dto.js';
import { UpdateDocumentTypeDto } from './dto/update-document-type.dto.js';
import { Role } from '../common/enums/role.enum.js';

@Injectable()
export class DocumentTypesService {
  constructor(private readonly documentTypesRepository: DocumentTypesRepository) {}

  async findAll(currentUser: { role: string }) {
    const availableOnly = currentUser.role === Role.RESIDENT;
    return this.documentTypesRepository.findAll(availableOnly);
  }

  async findOne(id: number, currentUser: { role: string }) {
    const docType = await this.documentTypesRepository.findOne(id);
    if (!docType) {
      throw new NotFoundException('Document type not found');
    }
    if (currentUser.role === Role.RESIDENT && !docType.isAvailable) {
      throw new NotFoundException('Document type not found or unavailable');
    }
    return docType;
  }

  async create(createDto: CreateDocumentTypeDto) {
    const existing = await this.documentTypesRepository.findByName(createDto.documentName);
    if (existing) {
      throw new ConflictException('Document type name already exists');
    }

    const docType = this.documentTypesRepository.create({
      documentName: createDto.documentName,
      description: createDto.description || null,
      isAvailable: createDto.isAvailable !== undefined ? createDto.isAvailable : true,
    });

    return this.documentTypesRepository.save(docType);
  }

  async update(id: number, updateDto: UpdateDocumentTypeDto) {
    const docType = await this.findOne(id, { role: Role.ADMIN });
    if (updateDto.documentName && updateDto.documentName !== docType.documentName) {
      const existing = await this.documentTypesRepository.findByName(updateDto.documentName);
      if (existing) {
        throw new ConflictException('Document type name already exists');
      }
    }

    await this.documentTypesRepository.update(id, updateDto);
    return this.findOne(id, { role: Role.ADMIN });
  }

  async remove(id: number) {
    await this.findOne(id, { role: Role.ADMIN });
    try {
      await this.documentTypesRepository.delete(id);
    } catch (error) {
      throw new ConflictException('Cannot delete document type because it has existing requests');
    }
  }
}
