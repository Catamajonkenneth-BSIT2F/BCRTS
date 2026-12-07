import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service.js';
import { CreateNotificationDto } from './dto/create-notification.dto.js';
import { UpdateNotificationDto } from './dto/update-notification.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('notifications')
  findAll(@CurrentUser() currentUser: { userId: number; role: string }) {
    return this.notificationsService.findAll(currentUser);
  }

  @Get('notifications/:id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: { userId: number; role: string },
  ) {
    return this.notificationsService.findOne(id, currentUser);
  }

  @Post('notifications')
  @Roles(Role.STAFF, Role.ADMIN)
  create(@Body() createDto: CreateNotificationDto) {
    return this.notificationsService.create(createDto);
  }

  @Patch('notifications/:id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateNotificationDto,
    @CurrentUser() currentUser: { userId: number; role: string },
  ) {
    return this.notificationsService.update(id, updateDto, currentUser);
  }

  @Delete('notifications/:id')
  @Roles(Role.ADMIN)
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.notificationsService.remove(id);
  }

  @Get('document-requests/:id/notifications')
  findByRequestId(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: { userId: number; role: string },
  ) {
    return this.notificationsService.findByRequestId(id, currentUser);
  }
}
