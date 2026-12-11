import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { User } from './entities/user.entity.js';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  async findAll() {
    return this.repository.find({
      select: {
        userId: true,
        fullName: true,
        email: true,
        role: true,
        contactNumber: true,
        birthDate: true,
        address: true,
        verified: true,
        verifiedBy: true,
        verifiedAt: true,
        strikes: true,
        createdAt: true,
      },
    });
  }

  async findOne(id: number, selectPassword = false) {
    return this.repository.findOne({
      where: { userId: id },
      select: selectPassword
        ? {
            userId: true,
            fullName: true,
            email: true,
            passwordHash: true,
            role: true,
            contactNumber: true,
            birthDate: true,
            address: true,
            verified: true,
            verifiedBy: true,
            verifiedAt: true,
            strikes: true,
            createdAt: true,
          }
        : {
            userId: true,
            fullName: true,
            email: true,
            role: true,
            contactNumber: true,
            birthDate: true,
            address: true,
            verified: true,
            verifiedBy: true,
            verifiedAt: true,
            strikes: true,
            createdAt: true,
          },
    });
  }

  async findByEmail(email: string, selectPassword = false) {
    return this.repository.findOne({
      where: { email },
      select: selectPassword
        ? {
            userId: true,
            fullName: true,
            email: true,
            passwordHash: true,
            role: true,
            contactNumber: true,
            createdAt: true,
          }
        : undefined,
    });
  }

  create(data: Partial<User>) {
    return this.repository.create(data);
  }

  save(user: User) {
    return this.repository.save(user);
  }

  async update(id: number, data: Partial<User>) {
    await this.repository.update(id, data);
    return this.findOne(id);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }

  async deleteWithRelated(id: number) {
    return this.repository.manager.transaction(async manager => {
      const requests = await manager.find('document_requests', {
        where: { userId: id },
      });
      const requestIds = requests.map((r: any) => r.requestId);

      if (requestIds.length > 0) {
        await manager.delete('request_status_history', { requestId: In(requestIds) });
        await manager.delete('notifications', { requestId: In(requestIds) });
        await manager.delete('document_requests', { userId: id });
      }

      await manager.delete('request_status_history', { updatedByUserId: id });
      await manager.delete('notifications', { userId: id });
      await manager.update('users', { verifiedBy: id }, { verifiedBy: null });
      await manager.delete(User, id);
    });
  }
}
