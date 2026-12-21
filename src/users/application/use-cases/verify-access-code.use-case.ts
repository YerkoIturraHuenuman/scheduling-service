import { Injectable } from '@nestjs/common';
import { AccessCodeHasherPort } from '@/shared/application/ports/access-code-hasher.port';
import { User } from '../../domain/entities/user.entity';
import { InvalidAccessCodeError } from '../../domain/errors/user-errors';
import { UsersRepositoryPort } from '../../domain/ports/users-repository.port';

@Injectable()
export class VerifyAccessCodeUseCase {
  constructor(
    private readonly users: UsersRepositoryPort,
    private readonly hasher: AccessCodeHasherPort,
  ) {}

  async execute(userId: string | undefined, code: string): Promise<User> {
    if (userId) {
      const credentials = await this.users.findCredentials(userId);
      const valid = await this.hasher.verify(code, credentials?.accessCodeHash ?? null);
      if (!credentials || !valid) throw new InvalidAccessCodeError();
      return credentials.user;
    }
    const candidates = await this.users.listCredentials();
    for (const candidate of candidates) {
      if (await this.hasher.verify(code, candidate.accessCodeHash)) return candidate.user;
    }
    throw new InvalidAccessCodeError();
  }
}
