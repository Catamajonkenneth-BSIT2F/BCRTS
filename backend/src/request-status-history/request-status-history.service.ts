import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { RequestStatusHistoryRepository } from './request-status-history.repository.js';
import { DocumentRequestsRepository } from '../document-requests/document-requests.repository.js';
import { Role } from '../common/enums/role.enum.js';

@Injectable()
export class RequestStatusHistoryService {
  constructor(
    private readonly historyRepository: RequestStatusHistoryRepository,
    private readonly requestRepository: DocumentRequestsRepository,
  ) {}

  async findAll(currentUser: { userId: number; role: string }, requestId?: number) {
    return this.historyRepository.findAll(currentUser, requestId);
  }

  async findOne(id: number, currentUser: { userId: number; role: string }) {
    const history = await this.historyRepository.findOne(id);

    if (!history) {
      throw new NotFoundException('Status history record not found');
    }

    if (currentUser.role === Role.RESIDENT && history.documentRequest.userId !== currentUser.userId) {
      throw new ForbiddenException('You are not authorized to view this status history');
    }

    return history;
  }

  async findByRequestId(requestId: number, currentUser: { userId: number; role: string }) {
    const request = await this.requestRepository.findOne(requestId);

    if (!request) {
      throw new NotFoundException('Document request not found');
    }

    if (currentUser.role === Role.RESIDENT && request.userId !== currentUser.userId) {
      throw new ForbiddenException('You are not authorized to view this request history');
    }

    return this.historyRepository.findByRequestId(requestId);
  }
}
