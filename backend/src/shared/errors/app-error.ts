import type { ApiErrorDetail, ApiErrorResponse, ErrorCode } from '@labcontrol/contracts';
import type { NextFunction, Request, Response } from 'express';
import type { AppLogger } from '../logging/logger.js';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: ApiErrorDetail[] | undefined;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: ApiErrorDetail[]
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class ValidationFormatError extends AppError {
  constructor(message = 'Los datos enviados tienen un formato inválido.', details?: ApiErrorDetail[]) {
    super(400, 'VALIDATION_FORMAT_ERROR', message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Autenticación requerida.', code: ErrorCode = 'UNAUTHORIZED') {
    super(401, code, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'No tienes permiso para realizar esta operación.', code: ErrorCode = 'FORBIDDEN') {
    super(403, code, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'El recurso solicitado no existe.') {
    super(404, 'NOT_FOUND', message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, code: ErrorCode = 'CONFLICT_STATE') {
    super(409, code, message);
  }
}

export class BusinessRuleError extends AppError {
  constructor(message: string, details?: ApiErrorDetail[]) {
    super(422, 'BUSINESS_RULE_VIOLATION', message, details);
  }
}

export function createErrorHandler(logger: AppLogger) {
  return (err: unknown, req: Request, res: Response, _next: NextFunction): void => {
    const requestId = req.requestId ?? 'unknown';

    if (err instanceof SyntaxError && 'body' in err) {
      const body: ApiErrorResponse = {
        error: {
          code: 'VALIDATION_FORMAT_ERROR',
          message: 'El cuerpo JSON está mal formado.',
          requestId,
        },
      };
      res.status(400).json(body);
      return;
    }

    if (err instanceof AppError) {
      const body: ApiErrorResponse = {
        error: {
          code: err.code,
          message: err.message,
          requestId,
          ...(err.details ? { details: err.details } : {}),
        },
      };
      res.status(err.statusCode).json(body);
      return;
    }

    logger.error({ err, requestId, path: req.originalUrl }, 'unhandled_server_error');
    const body: ApiErrorResponse = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Ocurrió un error interno inesperado.',
        requestId,
      },
    };
    res.status(500).json(body);
  };
}
