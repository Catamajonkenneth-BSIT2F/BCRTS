import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { RequestStatusHistoryService } from './request-status-history.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class RequestStatusHistoryController {
  constructor(private readonly historyService: RequestStatusHistoryService) {}

  @Get('request-status-history')
  findAll(
    @CurrentUser() currentUser: { userId: number; role: string },
    @Query('requestId') requestId?: string,
  ) {
    const reqId = requestId ? parseInt(requestId, 10) : undefined;
    return this.historyService.findAll(currentUser, reqId);
  }

  @Get('request-status-history/:id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: { userId: number; role: string },
  ) {
    return this.historyService.findOne(id, currentUser);
  }

  @Get('document-requests/:id/history')
  findByRequestId(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: { userId: number; role: string },
  ) {
    return this.historyService.findByRequestId(id, currentUser);
  }
}
