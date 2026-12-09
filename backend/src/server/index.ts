import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../app/create-app.js';
import { parseEnv } from '../shared/config/env.js';
import { systemClock } from '../shared/clock.js';
import { createPostgresHealthCheck } from '../shared/database/health.js';
import { createUnitOfWork } from '../shared/database/unit-of-work.js';
import { getPrismaClient, disconnectPrisma } from '../shared/database/prisma.js';
import { createLogger } from '../shared/logging/logger.js';
import type { AppServices } from '../shared/services.js';
import { expirePendingRequests } from '../modules/requests/requests.service.js';

const EXPIRY_INTERVAL_MS = 5 * 60_000;

function resolveStaticDir(isProduction: boolean): string | null {
  if (!isProduction) return null;

  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidate = path.resolve(here, '..', '..', '..', 'frontend', 'dist');
  return existsSync(path.join(candidate, 'index.html')) ? candidate : null;
}

function bootstrap(): void {
  const env = parseEnv(process.env);
  const logger = createLogger(env.LOG_LEVEL, env.NODE_ENV);
  const dbHealth = createPostgresHealthCheck(env.DATABASE_URL);
  const isProduction = env.NODE_ENV === 'production';

  const prisma = getPrismaClient();
  const services: AppServices = {
    prisma,
    uow: createUnitOfWork(prisma),
    clock: systemClock,
    session: {
      absoluteHours: env.SESSION_ABSOLUTE_HOURS,
      inactivityMinutes: env.SESSION_INACTIVITY_MINUTES,
      secure: env.NODE_ENV === 'production',
    },
  };

  const staticDir = resolveStaticDir(isProduction);
  if (isProduction && !staticDir) {
    logger.warn({ path: 'frontend/dist' }, 'frontend_dist_not_found');
  }

  const app = createApp({
    logger,
    checkDatabase: dbHealth.check,
    services,
    staticDir,
    allowedOrigin: env.FRONTEND_ORIGIN || null,
    isProduction,
  });

  const runExpiryJob = (): void => {
    void expirePendingRequests(services)
      .then((count) => {
        if (count > 0) {
          logger.info({ count }, 'requests_expired');
        }
      })
      .catch((err: unknown) => {
        logger.error({ err }, 'requests_expiry_failed');
      });
  };

  const expiryTimer = setInterval(runExpiryJob, EXPIRY_INTERVAL_MS);

  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'labcontrol_server_started');
    runExpiryJob();
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'labcontrol_server_stopping');
    clearInterval(expiryTimer);
    server.close(async () => {
      await dbHealth.close();
      await disconnectPrisma();
      logger.info('labcontrol_server_stopped');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

bootstrap();
