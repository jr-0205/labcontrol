import { Prisma } from '@prisma/client';
import type {
  CreateIncidentInput,
  ListIncidentsQuery,
  ValidateIncidentInput,
} from '@labcontrol/contracts';
import type { AuthContext } from '../../shared/auth/context.js';
import {
  BusinessRuleError,
  ConflictError,
  NotFoundError,
} from '../../shared/errors/app-error.js';
import type { AppServices } from '../../shared/services.js';
import { recordMovement } from '../history/record-movement.js';

const SAFE_USER = { id: true, nombre: true, email: true } as const;

const INCIDENT_INCLUDE = {
  equipo: { select: { id: true, codigoInventario: true, nombre: true } },
  reportadoPor: { select: SAFE_USER },
  validadaPor: { select: SAFE_USER },
} as const satisfies Prisma.IncidenciaInclude;

type IncidentWithRelations = Prisma.IncidenciaGetPayload<{ include: typeof INCIDENT_INCLUDE }>;

function toIncidentDto(incidencia: IncidentWithRelations) {
  return {
    id: incidencia.id,
    equipoId: incidencia.equipoId,
    prestamoId: incidencia.prestamoId,
    descripcion: incidencia.descripcion,
    severidad: incidencia.severidad,
    validada: incidencia.validada,
    observacionValidacion: incidencia.observacionValidacion,
    fechaReporte: incidencia.fecha.toISOString(),
    equipo: incidencia.equipo,
    reportadoPor: incidencia.reportadoPor,
    validadoPor: incidencia.validadaPor,
  };
}

export async function listIncidents(
  services: AppServices,
  _auth: AuthContext,
  query: ListIncidentsQuery
) {
  const where: Prisma.IncidenciaWhereInput = {};
  if (query.equipoId) {
    where.equipoId = query.equipoId;
  }
  if (query.validada) {
    where.validada = query.validada === 'true';
  }

  const [items, total] = await Promise.all([
    services.prisma.incidencia.findMany({
      where,
      include: INCIDENT_INCLUDE,
      orderBy: { fecha: 'desc' },
      take: query.limit ?? 50,
      skip: query.offset ?? 0,
    }),
    services.prisma.incidencia.count({ where }),
  ]);

  return { items: items.map(toIncidentDto), total };
}

export async function createIncident(
  services: AppServices,
  auth: AuthContext,
  input: CreateIncidentInput
) {
  const equipo = await services.prisma.equipo.findUnique({
    where: { id: input.equipoId },
    select: { id: true, estado: true },
  });
  if (!equipo) {
    throw new NotFoundError('El equipo no existe.');
  }

  if (input.prestamoId) {
    const prestamo = await services.prisma.prestamo.findUnique({
      where: { id: input.prestamoId },
      include: { detalles: { where: { equipoId: input.equipoId }, select: { equipoId: true } } },
    });
    if (!prestamo || prestamo.detalles.length === 0) {
      throw new BusinessRuleError('El préstamo indicado no incluye ese equipo.');
    }
  }

  const created = await services.uow.run(async (tx) => {
    const incidencia = await tx.incidencia.create({
      data: {
        equipoId: input.equipoId,
        prestamoId: input.prestamoId ?? null,
        reportadoPorId: auth.user.id,
        descripcion: input.descripcion,
        severidad: input.severidad,
        fecha: services.clock.now(),
      },
    });
    await recordMovement(tx, {
      entidad: 'EQUIPO',
      entidadId: input.equipoId,
      estadoAnterior: equipo.estado,
      estadoNuevo: equipo.estado,
      usuarioId: auth.user.id,
      observacion: `Incidencia ${input.severidad}: ${input.descripcion}`,
    });
    return tx.incidencia.findUniqueOrThrow({
      where: { id: incidencia.id },
      include: INCIDENT_INCLUDE,
    });
  });

  return toIncidentDto(created);
}

export async function validateIncident(
  services: AppServices,
  auth: AuthContext,
  incidentId: string,
  input: ValidateIncidentInput
) {
  const incidencia = await services.prisma.incidencia.findUnique({ where: { id: incidentId } });
  if (!incidencia) {
    throw new NotFoundError('La incidencia no existe.');
  }
  if (incidencia.validada) {
    throw new ConflictError('La incidencia ya fue validada.', 'CONFLICT_STATE');
  }

  const updated = await services.uow.run(async (tx) => {
    await tx.incidencia.update({
      where: { id: incidentId },
      data: {
        validada: true,
        validadaPorId: auth.user.id,
        observacionValidacion: input.observacion,
      },
    });
    await recordMovement(tx, {
      entidad: 'EQUIPO',
      entidadId: incidencia.equipoId,
      estadoAnterior: incidencia.severidad,
      estadoNuevo: incidencia.severidad,
      usuarioId: auth.user.id,
      observacion: `Incidencia validada: ${input.observacion}`,
    });
    return tx.incidencia.findUniqueOrThrow({
      where: { id: incidentId },
      include: INCIDENT_INCLUDE,
    });
  });

  return toIncidentDto(updated);
}
