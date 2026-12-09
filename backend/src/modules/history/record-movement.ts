import type { EntidadMovimiento, Prisma } from '@prisma/client';

export interface MovementInput {
  entidad: EntidadMovimiento;
  entidadId: string;
  estadoAnterior?: string | null;
  estadoNuevo: string;
  usuarioId?: string | null;
  esSistema?: boolean;
  observacion?: string | null;
  movimientoAnteriorId?: string | null;
}

/**
 * Puerto transaccional de historial (RN-07/RN-15). Se invoca dentro de la
 * misma transacción que la transición de dominio; `movimientos` es append-only.
 */
export async function recordMovement(
  db: Prisma.TransactionClient,
  input: MovementInput
): Promise<string> {
  const created = await db.movimiento.create({
    data: {
      entidad: input.entidad,
      entidadId: input.entidadId,
      estadoAnterior: input.estadoAnterior ?? null,
      estadoNuevo: input.estadoNuevo,
      usuarioId: input.usuarioId ?? null,
      esSistema: input.esSistema ?? false,
      observacion: input.observacion ?? null,
      movimientoAnteriorId: input.movimientoAnteriorId ?? null,
    },
  });
  return created.id;
}
