import { Module } from '@nestjs/common';
import { AccessCodeHasherPort } from '@/shared/application/ports/access-code-hasher.port';
import { ScryptAccessCodeHasher } from '@/shared/infrastructure/services/scrypt-access-code-hasher';
import { ListUsersUseCase } from './application/use-cases/list-users.use-case';
import { VerifyAccessCodeUseCase } from './application/use-cases/verify-access-code.use-case';
import { UsersRepositoryPort } from './domain/ports/users-repository.port';
import { UsersController } from './infrastructure/controllers/users.controller';
import { UsersRepository } from './infrastructure/repositories/users.repository';

@Module({
  controllers: [UsersController],
  providers: [
    ListUsersUseCase,
    VerifyAccessCodeUseCase,
    { provide: UsersRepositoryPort, useClass: UsersRepository },
    { provide: AccessCodeHasherPort, useClass: ScryptAccessCodeHasher },
  ],
})
export class UsersModule {}
