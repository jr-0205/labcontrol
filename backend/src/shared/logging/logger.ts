import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import pino from 'pino';

export type AppLogger = pino.Logger;

export function createLogger(level: string, env: string): AppLogger {
  return pino({
    level: env === 'test' ? 'silent' : level,
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'password',
        'passwordHash',
        'SESSION_SECRET',
        'DATABASE_URL',
      ],
      censor: '[REDACTED]',
    },
    base: {
      service: 'labcontrol-api',
      env,
    },
  });
}

declare global {
  namespace Express {
    interface Request {
      requestId: string;
    }
  }
}

export function requestLoggerMiddleware(logger: AppLogger) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const incomingId = req.header('x-request-id');
    const requestId = incomingId && incomingId.trim().length > 0 ? incomingId.trim() : randomUUID();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    const startedAt = Date.now();
    res.on('finish', () => {
      const durationMs = Date.now() - startedAt;
      const payload = {
        requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs,
      };
      if (res.statusCode >= 500) {
        logger.error(payload, 'http_request_error');
      } else if (res.statusCode === 401 || res.statusCode === 403 || res.statusCode === 409) {
        logger.warn(payload, 'http_request_rejected');
      } else {
        logger.info(payload, 'http_request');
      }
    });

    next();
  };
}
