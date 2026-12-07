import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { RequestStatusHistory } from './entities/request-status-history.entity.js';
import { Role } from '../common/enums/role.enum.js';

@Injectable()
export class RequestStatusHistoryRepository {
  constructor(
    @InjectRepository(RequestStatusHistory)
    private readonly repository: Repository<RequestStatusHistory>,
  ) {}

  async findAll(currentUser: { userId: number; role: string }, requestId?: number) {
    const query = this.repository
      .createQueryBuilder('history')
      .leftJoinAndSelect('history.documentRequest', 'request')
      .leftJoinAndSelect('history.updatedByUser', 'user');

    if (requestId) {
      query.andWhere('history.requestId = :requestId', { requestId });
    }

    if (currentUser.role === Role.RESIDENT) {
      query.andWhere('request.userId = :userId', { userId: currentUser.userId });
    }

    return query.getMany();
  }

  findOne(id: number) {
    return this.repository.findOne({
      where: { historyId: id },
      relations: {
        documentRequest: true,
        updatedByUser: true,
      },
    });
  }

  findByRequestId(requestId: number) {
    return this.repository.find({
      where: { requestId },
      relations: {
        updatedByUser: true,
      },
      order: { updatedAt: 'ASC' },
    });
  }

  create(data: Partial<RequestStatusHistory>, manager?: EntityManager) {
    if (manager) {
      return manager.create(RequestStatusHistory, data);
    }
    return this.repository.create(data);
  }

  save(history: RequestStatusHistory, manager?: EntityManager) {
    if (manager) {
      return manager.save(history);
    }
    return this.repository.save(history);
  }
}
