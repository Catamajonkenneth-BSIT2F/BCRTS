import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsService } from './notifications.service.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsRepository } from './notifications.repository.js';
import { Notification } from './entities/notification.entity.js';
import { DocumentRequestsModule } from '../document-requests/document-requests.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification]),
    forwardRef(() => DocumentRequestsModule),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsRepository],
  exports: [NotificationsService, NotificationsRepository],
})
export class NotificationsModule {}
