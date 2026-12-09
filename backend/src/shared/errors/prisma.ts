import { Prisma } from '@prisma/client';
import { ConflictError, NotFoundError } from './app-error.js';

/**
 * Traduce errores conocidos de Prisma al contrato HTTP de la aplicación.
 * Cualquier otro error se propaga sin cambios.
 */
export function mapPrismaError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      throw new ConflictError('Ya existe un registro con ese valor único.', 'CONFLICT_DUPLICATE');
    }
    if (error.code === 'P2025') {
      throw new NotFoundError();
    }
    if (error.code === 'P2003') {
      throw new ConflictError('La operación viola una referencia existente.', 'CONFLICT_STATE');
    }
  }
  throw error;
}
