import type { PrismaClient } from '@prisma/client';
import type { Clock } from './clock.js';
import type { UnitOfWork } from './database/unit-of-work.js';
import type { SessionConfig } from './auth/session.js';

export interface AppServices {
  prisma: PrismaClient;
  uow: UnitOfWork;
  clock: Clock;
  session: SessionConfig;
}
