import { Prisma } from '@prisma/client';
import type { DeliverLoanInput, ReturnLoanInput, ReviewEquipmentInput } from '@labcontrol/contracts';
import type { AuthContext } from '../../shared/auth/context.js';
import {
  BusinessRuleError,
  ConflictError,
  NotFoundError,
} from '../../shared/errors/app-error.js';
import type { AppServices } from '../../shared/services.js';
import { recordMovement } from '../history/record-movement.js';

const SAFE_USER = { id: true, nombre: true, email: true } as const;

const LOAN_INCLUDE = {
  solicitud: {
    select: {
      id: true,
      estado: true,
      motivo: true,
      grupoId: true,
      fechaDevolucionPrevista: true,
      alumno: { select: SAFE_USER },
      grupo: { select: { id: true, nombre: true } },
    },
  },
  encargadoEntrega: { select: SAFE_USER },
  encargadoDevolucion: { select: SAFE_USER },
  detalles: {
    include: {
      equipo: {
        select: { id: true, codigoInventario: true, nombre: true, estado: true, activo: true },
      },
    },
  },
} as const satisfies Prisma.PrestamoInclude;

type LoanWithRelations = Prisma.PrestamoGetPayload<{ include: typeof LOAN_INCLUDE }>;

function toLoanDto(prestamo: LoanWithRelations, now: Date) {
  const vencido =
    prestamo.estado === 'ACTIVO' &&
    now.getTime() > prestamo.solicitud.fechaDevolucionPrevista.getTime();

  return {
    id: prestamo.id,
    solicitudId: prestamo.solicitudId,
    estado: prestamo.estado,
    atrasado: prestamo.atrasado || vencido,
    fechaEntrega: prestamo.fechaEntrega.toISOString(),
    fechaDevolucionReal: prestamo.fechaDevolucionReal
      ? prestamo.fechaDevolucionReal.toISOString()
      : null,
    observacionDevolucion: prestamo.observacionDevolucion,
    solicitud: prestamo.solicitud,
    encargadoEntrega: prestamo.encargadoEntrega,
    encargadoDevolucion: prestamo.encargadoDevolucion,
    equipos: prestamo.detalles.map((detalle) => ({
      ...detalle.equipo,
      estadoDevolucion: detalle.estadoDevolucion,
      observacion: detalle.observacion,
      activo: detalle.activo,
    })),
  };
}

export async function listLoans(services: AppServices, _auth: AuthContext) {
  const loans = await services.prisma.prestamo.findMany({
    include: LOAN_INCLUDE,
    orderBy: { fechaEntrega: 'desc' },
    take: 200,
  });
  const now = services.clock.now();
  return loans.map((loan) => toLoanDto(loan, now));
}

export async function deliverLoan(
  services: AppServices,
  auth: AuthContext,
  input: DeliverLoanInput
) {
  const now = services.clock.now();

  const prestamo = await services.uow.run(async (tx) => {
    const solicitud = await tx.solicitud.findUnique({
      where: { id: input.solicitudId },
      include: { detalles: { select: { equipoId: true } } },
    });
    if (!solicitud) {
      throw new NotFoundError('La solicitud no existe.');
    }
    if (solicitud.estado !== 'AUTORIZADA') {
      throw new ConflictError(
        'La solicitud no está autorizada para entrega.',
        'CONFLICT_STATE'
      );
    }

    const equipoIds = solicitud.detalles.map((detalle) => detalle.equipoId);
    if (equipoIds.length === 0) {
      throw new BusinessRuleError('La solicitud no tiene equipos para entregar.');
    }

    for (const equipoId of equipoIds) {
      const updated = await tx.equipo.updateMany({
        where: { id: equipoId, estado: 'DISPONIBLE', activo: true },
        data: { estado: 'PRESTADO' },
      });
      if (updated.count !== 1) {
        throw new ConflictError(
          'Uno de los equipos ya no está disponible (RN-16).',
          'CONFLICT_CONCURRENCY'
        );
      }
    }

    const created = await tx.prestamo.create({
      data: {
        solicitudId: solicitud.id,
        encargadoEntregaId: auth.user.id,
        fechaEntrega: now,
        estado: 'ACTIVO',
      },
    });
    await tx.prestamoDetalle.createMany({
      data: equipoIds.map((equipoId) => ({ prestamoId: created.id, equipoId })),
    });
    await tx.solicitud.update({ where: { id: solicitud.id }, data: { estado: 'EN_PRESTAMO' } });

    await recordMovement(tx, {
      entidad: 'SOLICITUD',
      entidadId: solicitud.id,
      estadoAnterior: 'AUTORIZADA',
      estadoNuevo: 'EN_PRESTAMO',
      usuarioId: auth.user.id,
      observacion: 'Entrega registrada por el encargado',
    });
    await recordMovement(tx, {
      entidad: 'PRESTAMO',
      entidadId: created.id,
      estadoNuevo: 'ACTIVO',
      usuarioId: auth.user.id,
    });
    for (const equipoId of equipoIds) {
      await recordMovement(tx, {
        entidad: 'EQUIPO',
        entidadId: equipoId,
        estadoAnterior: 'DISPONIBLE',
        estadoNuevo: 'PRESTADO',
        usuarioId: auth.user.id,
        observacion: `Préstamo ${created.id}`,
      });
    }

    return tx.prestamo.findUniqueOrThrow({ where: { id: created.id }, include: LOAN_INCLUDE });
  });

  return toLoanDto(prestamo, now);
}

export async function returnLoan(
  services: AppServices,
  auth: AuthContext,
  loanId: string,
  input: ReturnLoanInput
) {
  const now = services.clock.now();

  const prestamo = await services.uow.run(async (tx) => {
    const current = await tx.prestamo.findUnique({
      where: { id: loanId },
      include: { detalles: { where: { activo: true }, select: { equipoId: true } } },
    });
    if (!current) {
      throw new NotFoundError('El préstamo no existe.');
    }
    if (current.estado !== 'ACTIVO') {
      throw new ConflictError('El préstamo ya está cerrado.', 'CONFLICT_STATE');
    }

    const expected = new Set(current.detalles.map((detalle) => detalle.equipoId));
    const provided = new Set(input.items.map((item) => item.equipoId));

    if (provided.size !== input.items.length) {
      throw new BusinessRuleError('La devolución contiene equipos repetidos.');
    }
    const missing = [...expected].filter((id) => !provided.has(id));
    const extra = [...provided].filter((id) => !expected.has(id));
    if (missing.length > 0 || extra.length > 0) {
      throw new BusinessRuleError(
        'La devolución debe incluir todos los equipos del préstamo (RN-18).'
      );
    }

    const solicitud = await tx.solicitud.findUnique({
      where: { id: current.solicitudId },
      select: { fechaDevolucionPrevista: true },
    });
    if (!solicitud) {
      throw new NotFoundError('La solicitud asociada no existe.');
    }

    const atrasado = now.getTime() > solicitud.fechaDevolucionPrevista.getTime();
    if (atrasado && !input.observacion?.trim()) {
      throw new BusinessRuleError(
        'La devolución está atrasada; registra una observación (RN-19).'
      );
    }

    for (const item of input.items) {
      if (item.estadoDevolucion === 'DANADO' && !item.observacion?.trim()) {
        throw new BusinessRuleError('Un equipo dañado requiere observación (RN-05).');
      }

      await tx.prestamoDetalle.update({
        where: { prestamoId_equipoId: { prestamoId: loanId, equipoId: item.equipoId } },
        data: {
          estadoDevolucion: item.estadoDevolucion,
          observacion: item.observacion ?? null,
          activo: false,
        },
      });

      const nuevoEstado = item.estadoDevolucion === 'DANADO' ? 'EN_REVISION' : 'DISPONIBLE';
      await tx.equipo.update({
        where: { id: item.equipoId },
        data: { estado: nuevoEstado },
      });
      await recordMovement(tx, {
        entidad: 'EQUIPO',
        entidadId: item.equipoId,
        estadoAnterior: 'PRESTADO',
        estadoNuevo: nuevoEstado,
        usuarioId: auth.user.id,
        observacion: item.observacion ?? null,
      });
    }

    const hayDano = input.items.some((item) => item.estadoDevolucion === 'DANADO');
    const estadoSolicitud = hayDano ? 'DEVUELTA_CON_DANO' : 'DEVUELTA';

    await tx.prestamo.update({
      where: { id: loanId },
      data: {
        estado: 'CERRADO',
        encargadoDevolucionId: auth.user.id,
        fechaDevolucionReal: now,
        atrasado,
        observacionDevolucion: input.observacion ?? null,
      },
    });
    await tx.solicitud.update({
      where: { id: current.solicitudId },
      data: { estado: estadoSolicitud },
    });

    await recordMovement(tx, {
      entidad: 'SOLICITUD',
      entidadId: current.solicitudId,
      estadoAnterior: 'EN_PRESTAMO',
      estadoNuevo: estadoSolicitud,
      usuarioId: auth.user.id,
      observacion: input.observacion ?? null,
    });
    await recordMovement(tx, {
      entidad: 'PRESTAMO',
      entidadId: loanId,
      estadoAnterior: 'ACTIVO',
      estadoNuevo: 'CERRADO',
      usuarioId: auth.user.id,
    });

    return tx.prestamo.findUniqueOrThrow({ where: { id: loanId }, include: LOAN_INCLUDE });
  });

  return toLoanDto(prestamo, now);
}

export async function reviewEquipment(
  services: AppServices,
  auth: AuthContext,
  equipmentId: string,
  input: ReviewEquipmentInput
) {
  const equipo = await services.prisma.equipo.findUnique({ where: { id: equipmentId } });
  if (!equipo) {
    throw new NotFoundError('El equipo no existe.');
  }
  if (equipo.estado !== 'EN_REVISION') {
    throw new ConflictError('El equipo no está en revisión (RN-12).', 'CONFLICT_STATE');
  }

  return services.uow.run(async (tx) => {
    const updated = await tx.equipo.update({
      where: { id: equipmentId },
      data:
        input.decision === 'BAJA'
          ? { estado: 'BAJA', activo: false, motivoBaja: input.observacion }
          : { estado: 'DISPONIBLE', activo: true, motivoBaja: null },
    });
    await recordMovement(tx, {
      entidad: 'EQUIPO',
      entidadId: equipmentId,
      estadoAnterior: 'EN_REVISION',
      estadoNuevo: input.decision,
      usuarioId: auth.user.id,
      observacion: input.observacion,
    });
    return {
      id: updated.id,
      codigoInventario: updated.codigoInventario,
      nombre: updated.nombre,
      estado: updated.estado,
      activo: updated.activo,
      motivoBaja: updated.motivoBaja,
    };
  });
}
