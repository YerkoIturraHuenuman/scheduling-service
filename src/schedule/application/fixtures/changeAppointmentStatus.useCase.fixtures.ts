import { UnitOfWorkPort } from '@/shared/application/ports/unitOfWork.port';

export const uow: UnitOfWorkPort = { run: (w) => w() };
