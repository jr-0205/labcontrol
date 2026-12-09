import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error.js';
import { isOperationAllowed } from '../authorization/policy.js';
import type { Operation } from '../authorization/matrix.js';

export function requireOperation(operation: Operation): RequestHandler {
  return (req, _res, next) => {
    const auth = req.auth;
    if (!auth) {
      next(new UnauthorizedError());
      return;
    }
    if (!isOperationAllowed(auth.user.rol, operation)) {
      next(new ForbiddenError('Tu rol no tiene permiso para esta operación.'));
      return;
    }
    next();
  };
}
