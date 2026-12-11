import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { DocumentRequest } from './entities/document-request.entity.js';
import { Role } from '../common/enums/role.enum.js';

@Injectable()
export class DocumentRequestsRepository {
  constructor(
    @InjectRepository(DocumentRequest)
    private readonly repository: Repository<DocumentRequest>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(currentUser: { userId: number; role: string }, status?: string) {
    const query = this.repository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.documentType', 'documentType')
      .leftJoinAndSelect('request.user', 'user')
      .leftJoinAndSelect('request.statusHistories', 'statusHistories');

    if (currentUser.role === Role.RESIDENT) {
      query.andWhere('request.userId = :userId', { userId: currentUser.userId });
    }

    if (status) {
      query.andWhere('request.status = :status', { status });
    }

    return query.orderBy('request.requestId', 'DESC').getMany();
  }

  findOne(id: number) {
    return this.repository.findOne({
      where: { requestId: id },
      relations: {
        documentType: true,
        user: true,
        statusHistories: true,
      },
    });
  }

  create(data: Partial<DocumentRequest>, manager?: EntityManager) {
    if (manager) {
      return manager.create(DocumentRequest, data);
    }
    return this.repository.create(data);
  }

  save(request: DocumentRequest, manager?: EntityManager) {
    if (manager) {
      return manager.save(request);
    }
    return this.repository.save(request);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }

  getDataSource() {
    return this.dataSource;
  }
}
