import { UnitOfWorkPort } from '@/shared/application/ports/unit-of-work.port';

export const uow: UnitOfWorkPort = { run: (w) => w() };
