import express, { type Express } from 'express';
import type { DatabaseHealthCheck } from '../shared/database/health.js';
import { createErrorHandler, NotFoundError } from '../shared/errors/app-error.js';
import { requestLoggerMiddleware, type AppLogger } from '../shared/logging/logger.js';

export interface CreateAppOptions {
  logger: AppLogger;
  checkDatabase: DatabaseHealthCheck;
  version?: string;
}

export function createApp(options: CreateAppOptions): Express {
  const { logger, checkDatabase, version = '0.1.0' } = options;
  const app = express();

  app.disable('x-powered-by');
  app.use(requestLoggerMiddleware(logger));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res) => {
    const databaseOk = await checkDatabase();
    if (!databaseOk) {
      res.status(503).json({
        status: 'degraded',
        version,
        database: 'down',
      });
      return;
    }

    res.status(200).json({
      status: 'ok',
      version,
      database: 'up',
    });
  });

  app.use('/api', (_req, _res, next) => {
    next(new NotFoundError('La ruta solicitada no existe.'));
  });

  app.use(createErrorHandler(logger));
  return app;
}
