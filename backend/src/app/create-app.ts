import express, { Router, type Express } from 'express';
import type { DatabaseHealthCheck } from '../shared/database/health.js';
import { createErrorHandler, NotFoundError } from '../shared/errors/app-error.js';
import { requestLoggerMiddleware, type AppLogger } from '../shared/logging/logger.js';
import { createAuthenticate } from '../shared/middleware/authenticate.js';
import { csrfProtection } from '../shared/middleware/csrf.js';
import type { AppServices } from '../shared/services.js';
import { createAuthRouter } from '../modules/auth/auth.routes.js';
import { createHistoryRouter } from '../modules/history/history.routes.js';
import { createIncidentsRouter } from '../modules/incidents/incidents.routes.js';
import { createInventoryRouter } from '../modules/inventory/inventory.routes.js';
import { createLoansRouter } from '../modules/loans/loans.routes.js';
import { createParametersRouter } from '../modules/parameters/parameters.routes.js';
import { createRequestsRouter } from '../modules/requests/requests.routes.js';
import { createUsersRouter } from '../modules/users/users.routes.js';

export interface CreateAppOptions {
  logger: AppLogger;
  checkDatabase: DatabaseHealthCheck;
  services?: AppServices;
  version?: string;
}

function mountApi(app: Express, services: AppServices): void {
  const authenticate = createAuthenticate({
    prisma: services.prisma,
    clock: services.clock,
    session: services.session,
  });
  const csrf = csrfProtection();

  const api = Router();
  api.use('/auth', createAuthRouter(services, { authenticate, csrf }));
  api.use(authenticate);
  api.use(csrf);
  api.use(createParametersRouter(services));
  api.use(createUsersRouter(services));
  api.use(createInventoryRouter(services));
  api.use(createRequestsRouter(services));
  api.use(createLoansRouter(services));
  api.use(createIncidentsRouter(services));
  api.use(createHistoryRouter(services));

  app.use('/api', api);
}

export function createApp(options: CreateAppOptions): Express {
  const { logger, checkDatabase, services, version = '0.1.0' } = options;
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

  if (services) {
    mountApi(app, services);
  }

  app.use('/api', (_req, _res, next) => {
    next(new NotFoundError('La ruta solicitada no existe.'));
  });

  app.use(createErrorHandler(logger));
  return app;
}
