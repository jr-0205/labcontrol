import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfProtection(): RequestHandler {
  return (req, _res, next) => {
    if (SAFE_METHODS.has(req.method)) {
      next();
      return;
    }

    const auth = req.auth;
    if (!auth) {
      next(new UnauthorizedError());
      return;
    }

    const token = req.header('x-csrf-token');
    if (!token || token !== auth.csrfToken) {
      next(new ForbiddenError('Token CSRF inválido o ausente.', 'CSRF_INVALID'));
      return;
    }

    next();
  };
}
