import { PrismaClient } from '@prisma/client';

let singleton: PrismaClient | undefined;

/**
 * Crea un cliente Prisma. Si se pasa `datasourceUrl` se usa explícitamente
 * (útil en pruebas o sembradores); si no, Prisma toma `DATABASE_URL`.
 */
export function createPrismaClient(datasourceUrl?: string): PrismaClient {
  if (datasourceUrl) {
    return new PrismaClient({ datasourceUrl });
  }
  return new PrismaClient();
}

/**
 * Cliente Prisma compartido por proceso. Evita abrir un pool por cada módulo.
 */
export function getPrismaClient(): PrismaClient {
  if (!singleton) {
    singleton = createPrismaClient(process.env.DATABASE_URL);
  }
  return singleton;
}

export async function disconnectPrisma(): Promise<void> {
  if (singleton) {
    await singleton.$disconnect();
    singleton = undefined;
  }
}
