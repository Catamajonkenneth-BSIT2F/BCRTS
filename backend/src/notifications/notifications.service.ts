import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { NotificationsRepository } from './notifications.repository.js';
import { DocumentRequestsRepository } from '../document-requests/document-requests.repository.js';
import { CreateNotificationDto } from './dto/create-notification.dto.js';
import { UpdateNotificationDto } from './dto/update-notification.dto.js';
import { Role } from '../common/enums/role.enum.js';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly requestRepository: DocumentRequestsRepository,
  ) {}

  async findAll(currentUser: { userId: number; role: string }) {
    return this.notificationsRepository.findAll(currentUser);
  }

  async findOne(id: number, currentUser: { userId: number; role: string }) {
    const notification = await this.notificationsRepository.findOne(id);
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }
    if (currentUser.role === Role.RESIDENT && notification.userId !== currentUser.userId) {
      throw new ForbiddenException('You are not authorized to view this notification');
    }
    return notification;
  }

  async create(createDto: CreateNotificationDto) {
    const notification = this.notificationsRepository.create({
      requestId: createDto.requestId,
      userId: createDto.userId,
      channel: createDto.channel,
      message: createDto.message,
      sentAt: new Date(),
      isRead: false,
    });
    return this.notificationsRepository.save(notification);
  }

  async update(id: number, updateDto: UpdateNotificationDto, currentUser: { userId: number; role: string }) {
    const notification = await this.findOne(id, currentUser);
    if (currentUser.role === Role.RESIDENT && notification.userId !== currentUser.userId) {
      throw new ForbiddenException('You are not authorized to update this notification');
    }
    await this.notificationsRepository.update(id, { isRead: updateDto.isRead });
    return this.findOne(id, currentUser);
  }

  async remove(id: number) {
    const notification = await this.notificationsRepository.findOne(id);
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }
    try {
      await this.notificationsRepository.delete(id);
      return {
        success: true,
        statusCode: 200,
        message: `Notification with ID ${id} successfully deleted.`,
      };
    } catch (error) {
      throw new ConflictException('Cannot delete notification because of related records.');
    }
  }

  async findByRequestId(requestId: number, currentUser: { userId: number; role: string }) {
    const request = await this.requestRepository.findOne(requestId);
    if (!request) {
      throw new NotFoundException('Document request not found');
    }
    if (currentUser.role === Role.RESIDENT && request.userId !== currentUser.userId) {
      throw new ForbiddenException('You are not authorized to view notifications for this request');
    }
    return this.notificationsRepository.findByRequestId(requestId);
  }
}
