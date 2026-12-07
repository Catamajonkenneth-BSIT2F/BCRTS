import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequestStatusHistoryService } from './request-status-history.service.js';
import { RequestStatusHistoryController } from './request-status-history.controller.js';
import { RequestStatusHistoryRepository } from './request-status-history.repository.js';
import { RequestStatusHistory } from './entities/request-status-history.entity.js';
import { DocumentRequestsModule } from '../document-requests/document-requests.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([RequestStatusHistory]),
    forwardRef(() => DocumentRequestsModule),
  ],
  controllers: [RequestStatusHistoryController],
  providers: [RequestStatusHistoryService, RequestStatusHistoryRepository],
  exports: [RequestStatusHistoryService, RequestStatusHistoryRepository],
})
export class RequestStatusHistoryModule {}
