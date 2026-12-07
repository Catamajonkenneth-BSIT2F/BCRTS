import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentRequestsService } from './document-requests.service.js';
import { DocumentRequestsController } from './document-requests.controller.js';
import { DocumentRequestsRepository } from './document-requests.repository.js';
import { DocumentRequest } from './entities/document-request.entity.js';
import { DocumentTypesModule } from '../document-types/document-types.module.js';
import { RequestStatusHistoryModule } from '../request-status-history/request-status-history.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([DocumentRequest]),
    DocumentTypesModule,
    forwardRef(() => RequestStatusHistoryModule),
    forwardRef(() => NotificationsModule),
  ],
  controllers: [DocumentRequestsController],
  providers: [DocumentRequestsService, DocumentRequestsRepository],
  exports: [DocumentRequestsService, DocumentRequestsRepository],
})
export class DocumentRequestsModule {}
