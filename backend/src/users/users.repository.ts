import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
            createdAt: true,
          }
        : {
            userId: true,
            fullName: true,
            email: true,
            role: true,
            contactNumber: true,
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
}
