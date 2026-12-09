import { Prisma } from '@prisma/client';
import type {
  AnnulRequestInput,
  CreateRequestInput,
  DecisionInput,
  ListRequestsQuery,
  RejectRequestInput,
  ReassignRequestInput,
} from '@labcontrol/contracts';
import type { AuthContext } from '../../shared/auth/context.js';
import {
  BusinessRuleError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../shared/errors/app-error.js';
import type { AppServices } from '../../shared/services.js';
import { recordMovement } from '../history/record-movement.js';
import { getLimits } from '../parameters/parameters.service.js';
import { addBusinessHours } from './business-hours.js';

const SAFE_USER = { id: true, nombre: true, email: true, rol: true, activo: true } as const;

const REQUEST_INCLUDE = {
  alumno: { select: SAFE_USER },
  docente: { select: SAFE_USER },
  grupo: { select: { id: true, nombre: true, docenteId: true } },
  detalles: {
    include: {
      equipo: { select: { id: true, codigoInventario: true, nombre: true, estado: true, activo: true } },
    },
  },
} as const satisfies Prisma.SolicitudInclude;

type RequestWithRelations = Prisma.SolicitudGetPayload<{ include: typeof REQUEST_INCLUDE }>;

const ACTIVE_REQUEST_STATES = ['PENDIENTE', 'AUTORIZADA', 'EN_PRESTAMO'] as const;

function toRequestDto(solicitud: RequestWithRelations) {
  return {
    id: solicitud.id,
    alumnoId: solicitud.alumnoId,
    docenteId: solicitud.docenteId,
    grupoId: solicitud.grupoId,
    estado: solicitud.estado,
    motivo: solicitud.motivo,
    fechaSolicitud: solicitud.fechaSolicitud.toISOString(),
    fechaDevolucionPrevista: solicitud.fechaDevolucionPrevista.toISOString(),
    observacionDecision: solicitud.observacionDecision,
    decididoEn: solicitud.decididoEn ? solicitud.decididoEn.toISOString() : null,
    alumno: solicitud.alumno,
    docente: solicitud.docente,
    grupo: solicitud.grupo,
    equipos: solicitud.detalles.map((detalle) => detalle.equipo),
  };
}

function assertCanView(auth: AuthContext, solicitud: RequestWithRelations): void {
  if (auth.user.rol === 'ADMIN' || auth.user.rol === 'ENCARGADO') {
    return;
  }
  if (auth.user.rol === 'ALUMNO') {
    if (solicitud.alumnoId !== auth.user.id) {
      throw new ForbiddenError('No puedes ver solicitudes de otro alumno.');
    }
    return;
  }
  if (solicitud.grupo.docenteId !== auth.user.id && solicitud.docenteId !== auth.user.id) {
    throw new ForbiddenError('La solicitud pertenece a otro grupo.');
  }
}

function assertDocenteOwns(auth: AuthContext, solicitud: RequestWithRelations): void {
  if (solicitud.grupo.docenteId !== auth.user.id && solicitud.docenteId !== auth.user.id) {
    throw new ForbiddenError('Solo el docente del grupo puede decidir esta solicitud.');
  }
}

export async function listRequests(
  services: AppServices,
  auth: AuthContext,
  query: ListRequestsQuery
) {
  const where: Prisma.SolicitudWhereInput = {};
  if (query.estado) {
    where.estado = query.estado;
  }
  if (query.alumnoId) {
    where.alumnoId = query.alumnoId;
  }
  if (query.grupoId) {
    where.grupoId = query.grupoId;
  }
  if (query.q) {
    where.motivo = { contains: query.q, mode: 'insensitive' };
  }

  if (auth.user.rol === 'ALUMNO') {
    where.alumnoId = auth.user.id;
  } else if (auth.user.rol === 'DOCENTE') {
    where.grupo = { docenteId: auth.user.id };
  }

  const [items, total] = await Promise.all([
    services.prisma.solicitud.findMany({
      where,
      include: REQUEST_INCLUDE,
      orderBy: { fechaSolicitud: 'desc' },
      take: query.limit ?? 50,
      skip: query.offset ?? 0,
    }),
    services.prisma.solicitud.count({ where }),
  ]);

  return { items: items.map(toRequestDto), total };
}

export async function getRequest(services: AppServices, auth: AuthContext, requestId: string) {
  const solicitud = await services.prisma.solicitud.findUnique({
    where: { id: requestId },
    include: REQUEST_INCLUDE,
  });
  if (!solicitud) {
    throw new NotFoundError('La solicitud no existe.');
  }
  assertCanView(auth, solicitud);
  return toRequestDto(solicitud);
}

export async function createRequest(
  services: AppServices,
  auth: AuthContext,
  input: CreateRequestInput
) {
  const limits = await getLimits(services);
  const equipoIds = [...new Set(input.equipoIds)];

  if (equipoIds.length !== input.equipoIds.length) {
    throw new BusinessRuleError('No puedes repetir el mismo equipo en una solicitud (RN-09).');
  }
  if (equipoIds.length > limits.maxEquiposPorSolicitud) {
    throw new BusinessRuleError(
      `Puedes solicitar como máximo ${limits.maxEquiposPorSolicitud} equipos por solicitud (RN-08).`
    );
  }

  const now = services.clock.now();
  if (input.fechaDevolucionPrevista.getTime() <= now.getTime()) {
    throw new BusinessRuleError('La fecha de devolución debe ser posterior a hoy (RN-08).');
  }

  const matricula = await services.prisma.matricula.findFirst({
    where: { alumnoId: auth.user.id },
    include: { grupo: { select: { id: true, docenteId: true, activo: true } } },
  });
  if (!matricula || !matricula.grupo.activo) {
    throw new BusinessRuleError('No tienes un grupo activo asignado para crear solicitudes.');
  }

  const activeCount = await services.prisma.solicitud.count({
    where: { alumnoId: auth.user.id, estado: { in: [...ACTIVE_REQUEST_STATES] } },
  });
  if (activeCount >= limits.maxSolicitudesActivasAlumno) {
    throw new ConflictError(
      `Has alcanzado el máximo de ${limits.maxSolicitudesActivasAlumno} solicitudes activas (RN-17).`,
      'CONFLICT_ACTIVE_REQUEST_LIMIT'
    );
  }

  const equipos = await services.prisma.equipo.findMany({
    where: { id: { in: equipoIds } },
    select: { id: true, estado: true, activo: true, nombre: true },
  });
  if (equipos.length !== equipoIds.length) {
    throw new BusinessRuleError('Alguno de los equipos seleccionados no existe.');
  }
  const unavailable = equipos.find((equipo) => !equipo.activo || equipo.estado !== 'DISPONIBLE');
  if (unavailable) {
    throw new ConflictError(
      `El equipo "${unavailable.nombre}" no está disponible (RN-01).`,
      'CONFLICT_STATE'
    );
  }

  const created = await services.uow.run(async (tx) => {
    const solicitud = await tx.solicitud.create({
      data: {
        alumnoId: auth.user.id,
        grupoId: matricula.grupo.id,
        docenteId: matricula.grupo.docenteId,
        motivo: input.motivo,
        fechaSolicitud: now,
        fechaDevolucionPrevista: input.fechaDevolucionPrevista,
      },
    });
    await tx.solicitudDetalle.createMany({
      data: equipoIds.map((equipoId) => ({ solicitudId: solicitud.id, equipoId })),
    });
    await recordMovement(tx, {
      entidad: 'SOLICITUD',
      entidadId: solicitud.id,
      estadoNuevo: 'PENDIENTE',
      usuarioId: auth.user.id,
      observacion: 'Solicitud creada',
    });
    return tx.solicitud.findUniqueOrThrow({ where: { id: solicitud.id }, include: REQUEST_INCLUDE });
  });

  return toRequestDto(created);
}

export async function cancelRequest(
  services: AppServices,
  auth: AuthContext,
  requestId: string,
  input: DecisionInput
) {
  const solicitud = await services.prisma.solicitud.findUnique({
    where: { id: requestId },
    include: REQUEST_INCLUDE,
  });
  if (!solicitud) {
    throw new NotFoundError('La solicitud no existe.');
  }
  if (solicitud.alumnoId !== auth.user.id) {
    throw new ForbiddenError('Solo puedes cancelar tus propias solicitudes.');
  }
  if (solicitud.estado !== 'PENDIENTE') {
    throw new ForbiddenError('Solo puedes cancelar solicitudes pendientes (RN-02).');
  }

  const updated = await services.uow.run(async (tx) => {
    await tx.solicitud.update({ where: { id: requestId }, data: { estado: 'CANCELADA' } });
    await recordMovement(tx, {
      entidad: 'SOLICITUD',
      entidadId: requestId,
      estadoAnterior: 'PENDIENTE',
      estadoNuevo: 'CANCELADA',
      usuarioId: auth.user.id,
      observacion: input.observacion ?? 'Cancelada por el alumno',
    });
    return tx.solicitud.findUniqueOrThrow({ where: { id: requestId }, include: REQUEST_INCLUDE });
  });

  return toRequestDto(updated);
}

export async function authorizeRequest(
  services: AppServices,
  auth: AuthContext,
  requestId: string,
  input: DecisionInput
) {
  const solicitud = await services.prisma.solicitud.findUnique({
    where: { id: requestId },
    include: REQUEST_INCLUDE,
  });
  if (!solicitud) {
    throw new NotFoundError('La solicitud no existe.');
  }
  assertDocenteOwns(auth, solicitud);
  if (solicitud.estado !== 'PENDIENTE') {
    throw new ConflictError('La solicitud ya fue decidida.', 'CONFLICT_STATE');
  }

  const now = services.clock.now();
  const updated = await services.uow.run(async (tx) => {
    await tx.solicitud.update({
      where: { id: requestId },
      data: {
        estado: 'AUTORIZADA',
        decididoEn: now,
        observacionDecision: input.observacion ?? null,
      },
    });
    await recordMovement(tx, {
      entidad: 'SOLICITUD',
      entidadId: requestId,
      estadoAnterior: 'PENDIENTE',
      estadoNuevo: 'AUTORIZADA',
      usuarioId: auth.user.id,
      observacion: input.observacion ?? 'Autorizada por el docente',
    });
    return tx.solicitud.findUniqueOrThrow({ where: { id: requestId }, include: REQUEST_INCLUDE });
  });

  return toRequestDto(updated);
}

export async function rejectRequest(
  services: AppServices,
  auth: AuthContext,
  requestId: string,
  input: RejectRequestInput
) {
  const solicitud = await services.prisma.solicitud.findUnique({
    where: { id: requestId },
    include: REQUEST_INCLUDE,
  });
  if (!solicitud) {
    throw new NotFoundError('La solicitud no existe.');
  }
  assertDocenteOwns(auth, solicitud);
  if (solicitud.estado !== 'PENDIENTE') {
    throw new ConflictError('La solicitud ya fue decidida.', 'CONFLICT_STATE');
  }

  const now = services.clock.now();
  const updated = await services.uow.run(async (tx) => {
    await tx.solicitud.update({
      where: { id: requestId },
      data: { estado: 'RECHAZADA', decididoEn: now, observacionDecision: input.observacion },
    });
    await recordMovement(tx, {
      entidad: 'SOLICITUD',
      entidadId: requestId,
      estadoAnterior: 'PENDIENTE',
      estadoNuevo: 'RECHAZADA',
      usuarioId: auth.user.id,
      observacion: input.observacion,
    });
    return tx.solicitud.findUniqueOrThrow({ where: { id: requestId }, include: REQUEST_INCLUDE });
  });

  return toRequestDto(updated);
}

export async function annulRequest(
  services: AppServices,
  auth: AuthContext,
  requestId: string,
  input: AnnulRequestInput
) {
  const solicitud = await services.prisma.solicitud.findUnique({
    where: { id: requestId },
    include: REQUEST_INCLUDE,
  });
  if (!solicitud) {
    throw new NotFoundError('La solicitud no existe.');
  }
  if (auth.user.rol === 'DOCENTE') {
    assertDocenteOwns(auth, solicitud);
  }
  if (solicitud.estado !== 'AUTORIZADA') {
    throw new ConflictError(
      'Solo se pueden anular solicitudes autorizadas antes de la entrega (RN-21).',
      'CONFLICT_STATE'
    );
  }

  const now = services.clock.now();
  const updated = await services.uow.run(async (tx) => {
    await tx.solicitud.update({
      where: { id: requestId },
      data: { estado: 'CANCELADA', decididoEn: now, observacionDecision: input.motivo },
    });
    await recordMovement(tx, {
      entidad: 'SOLICITUD',
      entidadId: requestId,
      estadoAnterior: 'AUTORIZADA',
      estadoNuevo: 'CANCELADA',
      usuarioId: auth.user.id,
      observacion: input.motivo,
    });
    return tx.solicitud.findUniqueOrThrow({ where: { id: requestId }, include: REQUEST_INCLUDE });
  });

  return toRequestDto(updated);
}

export async function reassignRequest(
  services: AppServices,
  auth: AuthContext,
  requestId: string,
  input: ReassignRequestInput
) {
  const solicitud = await services.prisma.solicitud.findUnique({
    where: { id: requestId },
    include: REQUEST_INCLUDE,
  });
  if (!solicitud) {
    throw new NotFoundError('La solicitud no existe.');
  }
  if (solicitud.estado !== 'PENDIENTE') {
    throw new ConflictError('Solo se pueden reasignar solicitudes pendientes.', 'CONFLICT_STATE');
  }

  const docente = await services.prisma.usuario.findUnique({
    where: { id: input.docenteId },
    select: { id: true, rol: true, activo: true },
  });
  if (!docente || docente.rol !== 'DOCENTE' || !docente.activo) {
    throw new BusinessRuleError('El docente destino debe existir, estar activo y tener rol DOCENTE.');
  }

  const updated = await services.uow.run(async (tx) => {
    await tx.solicitud.update({
      where: { id: requestId },
      data: { docenteId: input.docenteId },
    });
    await recordMovement(tx, {
      entidad: 'SOLICITUD',
      entidadId: requestId,
      estadoAnterior: 'PENDIENTE',
      estadoNuevo: 'PENDIENTE',
      usuarioId: auth.user.id,
      observacion: `Reasignada a docente ${input.docenteId}`,
    });
    return tx.solicitud.findUniqueOrThrow({ where: { id: requestId }, include: REQUEST_INCLUDE });
  });

  return toRequestDto(updated);
}

export async function expirePendingRequests(services: AppServices): Promise<number> {
  const limits = await getLimits(services);
  const pendientes = await services.prisma.solicitud.findMany({
    where: { estado: 'PENDIENTE' },
    select: { id: true, fechaSolicitud: true },
  });

  const now = services.clock.now();
  let expired = 0;

  for (const solicitud of pendientes) {
    const deadline = addBusinessHours(
      solicitud.fechaSolicitud,
      limits.horasHabilesCaducidad,
      limits.diasHabilesLunVie
    );
    if (now.getTime() < deadline.getTime()) {
      continue;
    }

    const changed = await services.uow.run(async (tx) => {
      const result = await tx.solicitud.updateMany({
        where: { id: solicitud.id, estado: 'PENDIENTE' },
        data: { estado: 'VENCIDA' },
      });
      if (result.count === 1) {
        await recordMovement(tx, {
          entidad: 'SOLICITUD',
          entidadId: solicitud.id,
          estadoAnterior: 'PENDIENTE',
          estadoNuevo: 'VENCIDA',
          esSistema: true,
          observacion: 'Caducidad automática (RN-10)',
        });
      }
      return result.count;
    });

    expired += changed;
  }

  return expired;
}
