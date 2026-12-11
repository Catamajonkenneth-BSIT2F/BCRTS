import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { DocumentRequestsRepository } from './document-requests.repository.js';
import { DocumentTypesRepository } from '../document-types/document-types.repository.js';
import { RequestStatusHistoryRepository } from '../request-status-history/request-status-history.repository.js';
import { NotificationsRepository } from '../notifications/notifications.repository.js';
import { CreateDocumentRequestDto } from './dto/create-document-request.dto.js';
import { UpdateDocumentRequestDto } from './dto/update-document-request.dto.js';
import { RequestStatus } from '../common/enums/request-status.enum.js';
import { Role } from '../common/enums/role.enum.js';
import { Channel } from '../common/enums/channel.enum.js';
import { DocumentRequest } from './entities/document-request.entity.js';

const allowedTransitions: Record<RequestStatus, RequestStatus[]> = {
  [RequestStatus.PENDING]: [RequestStatus.PROCESSING, RequestStatus.EXPIRED],
  [RequestStatus.PROCESSING]: [RequestStatus.APPROVED, RequestStatus.EXPIRED],
  [RequestStatus.APPROVED]: [RequestStatus.RELEASED],
  [RequestStatus.RELEASED]: [],
  [RequestStatus.EXPIRED]: [],
};

const statusMessages: Record<RequestStatus, string> = {
  [RequestStatus.PENDING]: 'Your document request has been submitted.',
  [RequestStatus.PROCESSING]: 'Your document request is being reviewed.',
  [RequestStatus.APPROVED]: 'Your request has been approved. Please follow collection instructions.',
  [RequestStatus.RELEASED]: 'Your document has been marked as released.',
  [RequestStatus.EXPIRED]: 'Your document request has expired.',
};

@Injectable()
export class DocumentRequestsService {
  constructor(
    private readonly requestRepository: DocumentRequestsRepository,
    private readonly documentTypeRepository: DocumentTypesRepository,
    private readonly historyRepository: RequestStatusHistoryRepository,
    private readonly notificationRepository: NotificationsRepository,
  ) {}

  async findAll(currentUser: { userId: number; role: string }, status?: string) {
    return this.requestRepository.findAll(currentUser, status);
  }

  async findOne(id: number, currentUser: { userId: number; role: string }) {
    const request = await this.requestRepository.findOne(id);

    if (!request) {
      throw new NotFoundException('Document request not found');
    }

    if (currentUser.role === Role.RESIDENT && request.userId !== currentUser.userId) {
      throw new ForbiddenException('You are not authorized to view this document request');
    }

    return request;
  }

  async create(createDto: CreateDocumentRequestDto, currentUser: { userId: number }) {
    const docType = await this.documentTypeRepository.findOne(createDto.documentTypeId);

    if (!docType) {
      throw new NotFoundException('Document type not found');
    }

    if (!docType.isAvailable) {
      throw new ConflictException('Selected document type is currently unavailable');
    }

    const dataSource = this.requestRepository.getDataSource();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const request = this.requestRepository.create(
        {
          userId: currentUser.userId,
          documentTypeId: createDto.documentTypeId,
          purpose: createDto.purpose,
          status: RequestStatus.PENDING,
          remarks: null,
        },
        queryRunner.manager,
      );

      const savedRequest = await this.requestRepository.save(request, queryRunner.manager);

      const history = this.historyRepository.create(
        {
          requestId: savedRequest.requestId,
          updatedByUserId: currentUser.userId,
          previousStatus: null,
          newStatus: RequestStatus.PENDING,
          remarks: 'Initial request submission',
        },
        queryRunner.manager,
      );
      await this.historyRepository.save(history, queryRunner.manager);

      const notification = this.notificationRepository.create(
        {
          requestId: savedRequest.requestId,
          userId: currentUser.userId,
          channel: Channel.EMAIL,
          message: statusMessages[RequestStatus.PENDING],
          sentAt: new Date(),
          isRead: false,
        },
        queryRunner.manager,
      );
      await this.notificationRepository.save(notification, queryRunner.manager);

      await queryRunner.commitTransaction();
      return this.findOne(savedRequest.requestId, { userId: currentUser.userId, role: Role.RESIDENT });
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async updateStatus(
    id: number,
    updateDto: UpdateDocumentRequestDto,
    currentUser: { userId: number },
  ) {
    const request = await this.requestRepository.findOne(id);

    if (!request) {
      throw new NotFoundException('Document request not found');
    }

    const currentStatus = request.status;
    const newStatus = updateDto.status;

    if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
      throw new ConflictException(
        `Invalid request status transition from '${currentStatus}' to '${newStatus}'.`,
      );
    }

    const dataSource = this.requestRepository.getDataSource();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      request.status = newStatus;
      if (updateDto.remarks !== undefined) {
        request.remarks = updateDto.remarks;
      }
      await this.requestRepository.save(request, queryRunner.manager);

      const history = this.historyRepository.create(
        {
          requestId: request.requestId,
          updatedByUserId: currentUser.userId,
          previousStatus: currentStatus,
          newStatus: newStatus,
          remarks: updateDto.remarks || null,
        },
        queryRunner.manager,
      );
      await this.historyRepository.save(history, queryRunner.manager);

      const notification = this.notificationRepository.create(
        {
          requestId: request.requestId,
          userId: request.userId,
          channel: Channel.EMAIL,
          message: statusMessages[newStatus],
          sentAt: new Date(),
          isRead: false,
        },
        queryRunner.manager,
      );
      await this.notificationRepository.save(notification, queryRunner.manager);

      await queryRunner.commitTransaction();
      return this.findOne(id, { userId: currentUser.userId, role: Role.STAFF });
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async remove(id: number) {
    const request = await this.requestRepository.findOne(id);
    if (!request) {
      throw new NotFoundException('Document request not found');
    }
    try {
      await this.requestRepository.delete(id);
    } catch (error) {
      throw new ConflictException('Cannot delete request because it has related history or notification records');
    }
  }
}
