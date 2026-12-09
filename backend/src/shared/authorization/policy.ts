import type { RolUsuario } from '@labcontrol/contracts';
import { ForbiddenError } from '../errors/app-error.js';
import { OPERATION_ROLES, type Operation } from './matrix.js';

export function isOperationAllowed(role: RolUsuario, operation: Operation): boolean {
  const roles = OPERATION_ROLES[operation];
  return roles ? roles.includes(role) : false;
}

export function assertOperationAllowed(role: RolUsuario, operation: Operation): void {
  if (!isOperationAllowed(role, operation)) {
    throw new ForbiddenError('Tu rol no tiene permiso para esta operación.');
  }
}
