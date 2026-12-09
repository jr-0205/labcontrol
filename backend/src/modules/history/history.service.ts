import { Prisma } from '@prisma/client';
import type {
  CorrectionInput,
  HistoryQuery,
  ReportSummaryQuery,
} from '@labcontrol/contracts';
import type { AuthContext } from '../../shared/auth/context.js';
import { NotFoundError } from '../../shared/errors/app-error.js';
import type { AppServices } from '../../shared/services.js';
import { recordMovement } from './record-movement.js';

const MOVEMENT_SELECT = {
  id: true,
  entidad: true,
  entidadId: true,
  estadoAnterior: true,
  estadoNuevo: true,
  usuarioId: true,
  esSistema: true,
  observacion: true,
  movimientoAnteriorId: true,
  fecha: true,
} as const;

type MovementRow = Prisma.MovimientoGetPayload<{ select: typeof MOVEMENT_SELECT }>;

function toMovementDto(movimiento: MovementRow) {
  return {
    id: movimiento.id,
    entidad: movimiento.entidad,
    entidadId: movimiento.entidadId,
    estadoAnterior: movimiento.estadoAnterior,
    estadoNuevo: movimiento.estadoNuevo,
    usuarioId: movimiento.usuarioId,
    esSistema: movimiento.esSistema,
    observacion: movimiento.observacion,
    correctsMovementId: movimiento.movimientoAnteriorId,
    fecha: movimiento.fecha.toISOString(),
  };
}

async function buildScope(auth: AuthContext, services: AppServices): Promise<Prisma.MovimientoWhereInput[]> {
  if (auth.user.rol === 'ADMIN' || auth.user.rol === 'ENCARGADO') {
    return [];
  }

  const solicitudes = await services.prisma.solicitud.findMany({
    where:
      auth.user.rol === 'ALUMNO'
        ? { alumnoId: auth.user.id }
        : { grupo: { docenteId: auth.user.id } },
    select: { id: true },
  });
  const solicitudIds = solicitudes.map((solicitud) => solicitud.id);

  const prestamos = solicitudIds.length
    ? await services.prisma.prestamo.findMany({
        where: { solicitudId: { in: solicitudIds } },
        select: { id: true, detalles: { select: { equipoId: true } } },
      })
    : [];
  const prestamoIds = prestamos.map((prestamo) => prestamo.id);
  const equipoIds = [
    ...new Set(prestamos.flatMap((prestamo) => prestamo.detalles.map((d) => d.equipoId))),
  ];

  return [
    {
      OR: [
        { usuarioId: auth.user.id },
        { entidad: 'SOLICITUD', entidadId: { in: solicitudIds } },
        { entidad: 'PRESTAMO', entidadId: { in: prestamoIds } },
        { entidad: 'EQUIPO', entidadId: { in: equipoIds } },
      ],
    },
  ];
}

export async function listMovements(
  services: AppServices,
  auth: AuthContext,
  query: HistoryQuery
) {
  const where: Prisma.MovimientoWhereInput = {};
  if (query.entidad) {
    where.entidad = query.entidad;
  }
  if (query.entidadId) {
    where.entidadId = query.entidadId;
  }
  if (query.desde || query.hasta) {
    where.fecha = {};
    if (query.desde) {
      where.fecha.gte = query.desde;
    }
    if (query.hasta) {
      where.fecha.lte = query.hasta;
    }
  }

  const scope = await buildScope(auth, services);
  if (scope.length > 0) {
    where.AND = scope;
  }

  const [items, total] = await Promise.all([
    services.prisma.movimiento.findMany({
      where,
      select: MOVEMENT_SELECT,
      orderBy: { fecha: 'desc' },
      take: query.limit ?? 50,
      skip: query.offset ?? 0,
    }),
    services.prisma.movimiento.count({ where }),
  ]);

  return { items: items.map(toMovementDto), total };
}

export async function correctMovement(
  services: AppServices,
  auth: AuthContext,
  movementId: string,
  input: CorrectionInput
) {
  const original = await services.prisma.movimiento.findUnique({ where: { id: movementId } });
  if (!original) {
    throw new NotFoundError('El movimiento no existe.');
  }

  const created = await services.uow.run(async (tx) => {
    const id = await recordMovement(tx, {
      entidad: original.entidad,
      entidadId: original.entidadId,
      estadoAnterior: original.estadoNuevo,
      estadoNuevo: input.estadoNuevo ?? original.estadoNuevo,
      usuarioId: auth.user.id,
      observacion: input.observacion,
      movimientoAnteriorId: original.id,
    });
    return tx.movimiento.findUniqueOrThrow({ where: { id }, select: MOVEMENT_SELECT });
  });

  return toMovementDto(created);
}

export async function summaryReport(
  services: AppServices,
  _auth: AuthContext,
  query: ReportSummaryQuery
) {
  const where: Prisma.MovimientoWhereInput = {};
  if (query.desde || query.hasta) {
    where.fecha = {};
    if (query.desde) {
      where.fecha.gte = query.desde;
    }
    if (query.hasta) {
      where.fecha.lte = query.hasta;
    }
  }

  const rows = await services.prisma.movimiento.findMany({
    where,
    select: { entidad: true, estadoNuevo: true, fecha: true },
  });

  const porEntidad: Record<string, number> = {};
  const porEstado: Record<string, number> = {};
  const porDia: Record<string, number> = {};

  for (const row of rows) {
    porEntidad[row.entidad] = (porEntidad[row.entidad] ?? 0) + 1;
    const estado = row.estadoNuevo ?? 'SIN_CAMBIO';
    porEstado[estado] = (porEstado[estado] ?? 0) + 1;
    const dia = row.fecha.toISOString().slice(0, 10);
    porDia[dia] = (porDia[dia] ?? 0) + 1;
  }

  return {
    desde: query.desde ? query.desde.toISOString() : null,
    hasta: query.hasta ? query.hasta.toISOString() : null,
    total: rows.length,
    porEntidad,
    porEstado,
    porDia,
  };
}
