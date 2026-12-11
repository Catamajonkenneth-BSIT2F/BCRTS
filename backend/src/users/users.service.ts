import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { UsersRepository } from './users.repository.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { Role } from '../common/enums/role.enum.js';
import { User } from './entities/user.entity.js';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async findAll() {
    return this.usersRepository.findAll();
  }

  async findOne(id: number, currentUser: { userId: number; role: string }) {
    const user = await this.usersRepository.findOne(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (currentUser.role !== Role.ADMIN && currentUser.userId !== id) {
      throw new ForbiddenException('You are not authorized to view this user profile');
    }

    return user;
  }

  async create(createUserDto: CreateUserDto) {
    const existing = await this.usersRepository.findByEmail(createUserDto.email);
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(createUserDto.password, 12);
    const user = this.usersRepository.create({
      fullName: createUserDto.fullName,
      email: createUserDto.email,
      passwordHash,
      role: createUserDto.role,
      contactNumber: createUserDto.contactNumber || null,
      birthDate: createUserDto.birthDate || null,
      address: createUserDto.address || null,
      verified: createUserDto.verified ?? (createUserDto.role !== Role.RESIDENT),
      strikes: createUserDto.strikes || 0,
    });

    const saved = await this.usersRepository.save(user);
    return this.findOne(saved.userId, { userId: saved.userId, role: Role.ADMIN });
  }

  async update(id: number, updateUserDto: UpdateUserDto, currentUser: { userId: number; role: string }) {
    const user = await this.usersRepository.findOne(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (currentUser.role !== Role.ADMIN && currentUser.userId !== id && currentUser.role !== Role.STAFF) {
      throw new ForbiddenException('You are not authorized to update this user profile');
    }

    if (currentUser.role === Role.RESIDENT && (updateUserDto.role !== undefined || updateUserDto.verified !== undefined || updateUserDto.strikes !== undefined)) {
      throw new ForbiddenException('Residents cannot change role, verification status, or strikes');
    }

    if (updateUserDto.email) {
      const existing = await this.usersRepository.findByEmail(updateUserDto.email);
      if (existing && existing.userId !== id) {
        throw new ConflictException('Email is already in use by another user');
      }
    }

    const updateData: Partial<User> = {};
    if (updateUserDto.fullName !== undefined) updateData.fullName = updateUserDto.fullName;
    if (updateUserDto.email !== undefined) updateData.email = updateUserDto.email;
    if (updateUserDto.contactNumber !== undefined) updateData.contactNumber = updateUserDto.contactNumber;
    if (updateUserDto.birthDate !== undefined) updateData.birthDate = updateUserDto.birthDate;
    if (updateUserDto.address !== undefined) updateData.address = updateUserDto.address;
    if (updateUserDto.verified !== undefined) updateData.verified = updateUserDto.verified;
    if (updateUserDto.verifiedBy !== undefined) updateData.verifiedBy = updateUserDto.verifiedBy;
    if (updateUserDto.verifiedAt !== undefined) updateData.verifiedAt = updateUserDto.verifiedAt ? new Date(updateUserDto.verifiedAt) : null;
    if (updateUserDto.strikes !== undefined) updateData.strikes = updateUserDto.strikes;
    if (currentUser.role === Role.ADMIN && updateUserDto.role !== undefined) {
      updateData.role = updateUserDto.role;
    }
    if (updateUserDto.password) {
      updateData.passwordHash = await bcrypt.hash(updateUserDto.password, 12);
    }

    await this.usersRepository.update(id, updateData);
    return this.findOne(id, currentUser);
  }

  async remove(id: number) {
    const user = await this.usersRepository.findOne(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    try {
      await this.usersRepository.deleteWithRelated(id);
    } catch (error: any) {
      throw new ConflictException(`Cannot delete user because they have related records: ${error.message}`);
    }
  }
}
