import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { Notification } from './entities/notification.entity.js';
import { Role } from '../common/enums/role.enum.js';

@Injectable()
export class NotificationsRepository {
  constructor(
    @InjectRepository(Notification)
    private readonly repository: Repository<Notification>,
  ) {}

  async findAll(currentUser: { userId: number; role: string }) {
    const query = this.repository.createQueryBuilder('notification');
    if (currentUser.role === Role.RESIDENT) {
      query.where('notification.userId = :userId', { userId: currentUser.userId });
    }
    return query.orderBy('notification.notificationId', 'DESC').getMany();
  }

  findOne(id: number) {
    return this.repository.findOne({ where: { notificationId: id } });
  }

  findByRequestId(requestId: number) {
    return this.repository.find({
      where: { requestId },
      order: { notificationId: 'DESC' },
    });
  }

  create(data: Partial<Notification>, manager?: EntityManager) {
    if (manager) {
      return manager.create(Notification, data);
    }
    return this.repository.create(data);
  }

  save(notification: Notification, manager?: EntityManager) {
    if (manager) {
      return manager.save(notification);
    }
    return this.repository.save(notification);
  }

  async update(id: number, data: Partial<Notification>) {
    await this.repository.update(id, data);
    return this.findOne(id);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }
}
