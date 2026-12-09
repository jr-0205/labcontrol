import path from 'node:path';
import express, { Router, type Express, type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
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
  /** Directorio de `frontend/dist` para servir la SPA en producción. */
  staticDir?: string | null;
  /** Origen explícito permitido por CORS; vacío desactiva CORS (mismo origen). */
  allowedOrigin?: string | null;
  isProduction?: boolean;
}

const CONTENT_SECURITY_POLICY = {
  directives: {
    defaultSrc: ["'self'"],
    baseUri: ["'self'"],
    fontSrc: ["'self'", 'data:'],
    imgSrc: ["'self'", 'data:'],
    objectSrc: ["'none'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    connectSrc: ["'self'"],
    frameAncestors: ["'none'"],
    formAction: ["'self'"],
    upgradeInsecureRequests: null,
  },
};

function securityHeaders(isProduction: boolean) {
  return helmet({
    contentSecurityPolicy: CONTENT_SECURITY_POLICY,
    crossOriginEmbedderPolicy: false,
    ...(isProduction ? {} : { hsts: false }),
  });
}

function optionalCors(allowedOrigin: string | null) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!allowedOrigin) {
      next();
      return;
    }

    if (req.header('origin') === allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  };
}

function serveSpa(app: Express, staticDir: string): void {
  const indexFile = path.join(staticDir, 'index.html');

  app.use(express.static(staticDir, { index: false, maxAge: '1h' }));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || path.extname(req.path) !== '') {
      next();
      return;
    }
    res.sendFile(indexFile, (error) => {
      if (error) next(error);
    });
  });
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
  const {
    logger,
    checkDatabase,
    services,
    version = '0.1.0',
    staticDir = null,
    allowedOrigin = null,
    isProduction = false,
  } = options;
  const app = express();

  app.disable('x-powered-by');
  app.use(securityHeaders(isProduction));
  app.use(optionalCors(allowedOrigin));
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

  if (staticDir) {
    serveSpa(app, staticDir);
  }

  app.use('/api', (_req, _res, next) => {
    next(new NotFoundError('La ruta solicitada no existe.'));
  });

  app.use(createErrorHandler(logger));
  return app;
}
