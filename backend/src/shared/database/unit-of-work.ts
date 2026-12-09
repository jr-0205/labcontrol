import type { Prisma, PrismaClient } from '@prisma/client';

export type TransactionClient = Prisma.TransactionClient;

export interface UnitOfWork {
  /**
   * Ejecuta `work` dentro de una transacción interactiva de PostgreSQL.
   * Si `work` lanza un error, Prisma revierte toda la transacción.
   */
  run<T>(work: (tx: TransactionClient) => Promise<T>): Promise<T>;
}

export interface UnitOfWorkOptions {
  maxWait?: number;
  timeout?: number;
}

/**
 * Puerto transaccional de la aplicación. Los casos de uso que tocan varias
 * tablas (entregas, devoluciones, historial) deben depender de esta interfaz
 * y no del cliente Prisma concreto.
 */
export function createUnitOfWork(
  prisma: PrismaClient,
  options: UnitOfWorkOptions = {}
): UnitOfWork {
  return {
    run: (work) =>
      prisma.$transaction((tx) => work(tx), {
        maxWait: options.maxWait ?? 5_000,
        timeout: options.timeout ?? 15_000,
      }),
  };
}
