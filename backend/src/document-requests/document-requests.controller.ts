import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseIntPipe,
  HttpCode,
} from '@nestjs/common';
import { DocumentRequestsService } from './document-requests.service.js';
import { CreateDocumentRequestDto } from './dto/create-document-request.dto.js';
import { UpdateDocumentRequestDto } from './dto/update-document-request.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('document-requests')
export class DocumentRequestsController {
  constructor(private readonly documentRequestsService: DocumentRequestsService) {}

  @Get()
  findAll(
    @CurrentUser() currentUser: { userId: number; role: string },
    @Query('status') status?: string,
  ) {
    return this.documentRequestsService.findAll(currentUser, status);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: { userId: number; role: string },
  ) {
    return this.documentRequestsService.findOne(id, currentUser);
  }

  @Post()
  @Roles(Role.RESIDENT)
  create(
    @Body() createDto: CreateDocumentRequestDto,
    @CurrentUser() currentUser: { userId: number },
  ) {
    return this.documentRequestsService.create(createDto, currentUser);
  }

  @Patch(':id')
  @Roles(Role.STAFF, Role.ADMIN)
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateDocumentRequestDto,
    @CurrentUser() currentUser: { userId: number },
  ) {
    return this.documentRequestsService.updateStatus(id, updateDto, currentUser);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.documentRequestsService.remove(id);
  }
}
