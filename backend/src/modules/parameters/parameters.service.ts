import type { ParameterLimits, UpdateParameterInput } from '@labcontrol/contracts';
import { AppError, NotFoundError } from '../../shared/errors/app-error.js';
import type { AppServices } from '../../shared/services.js';
import { recordMovement } from '../history/record-movement.js';

const DEFAULT_LIMITS: ParameterLimits = {
  maxEquiposPorSolicitud: 3,
  maxSolicitudesActivasAlumno: 2,
  horasHabilesCaducidad: 48,
  diasHabilesLunVie: true,
};

const LIMIT_KEYS = [
  'MAX_EQUIPOS_POR_SOLICITUD',
  'MAX_SOLICITUDES_ACTIVAS_ALUMNO',
  'HORAS_HABILES_CADUCIDAD',
  'DIAS_HABILES_LUN_VIE',
] as const;

export async function getLimits(services: AppServices): Promise<ParameterLimits> {
  const rows = await services.prisma.parametro.findMany({
    where: { clave: { in: [...LIMIT_KEYS] } },
    select: { clave: true, valor: true },
  });
  const values = new Map(rows.map((row) => [row.clave, row.valor]));

  const readInt = (key: string, fallback: number): number => {
    const raw = values.get(key);
    if (raw === undefined) {
      return fallback;
    }
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  };

  const rawBool = values.get('DIAS_HABILES_LUN_VIE');
  const diasHabilesLunVie =
    rawBool === undefined ? DEFAULT_LIMITS.diasHabilesLunVie : rawBool === 'true';

  return {
    maxEquiposPorSolicitud: readInt(
      'MAX_EQUIPOS_POR_SOLICITUD',
      DEFAULT_LIMITS.maxEquiposPorSolicitud
    ),
    maxSolicitudesActivasAlumno: readInt(
      'MAX_SOLICITUDES_ACTIVAS_ALUMNO',
      DEFAULT_LIMITS.maxSolicitudesActivasAlumno
    ),
    horasHabilesCaducidad: readInt(
      'HORAS_HABILES_CADUCIDAD',
      DEFAULT_LIMITS.horasHabilesCaducidad
    ),
    diasHabilesLunVie,
  };
}

export async function listParameters(services: AppServices) {
  const rows = await services.prisma.parametro.findMany({ orderBy: { clave: 'asc' } });
  return rows.map((row) => ({
    clave: row.clave,
    valor: row.valor,
    tipo: row.tipo,
    descripcion: row.descripcion,
    actualizadoEn: row.actualizadoEn.toISOString(),
  }));
}

function assertValidValue(tipo: string, valor: string, clave: string): void {
  if (tipo === 'INT') {
    if (!/^\d+$/.test(valor) || Number.parseInt(valor, 10) < 1) {
      throw new AppError(
        422,
        'BUSINESS_RULE_VIOLATION',
        `El parámetro ${clave} debe ser un entero positivo.`
      );
    }
    return;
  }
  if (tipo === 'BOOLEAN') {
    if (valor !== 'true' && valor !== 'false') {
      throw new AppError(
        422,
        'BUSINESS_RULE_VIOLATION',
        `El parámetro ${clave} debe ser "true" o "false".`
      );
    }
    return;
  }
  if (valor.trim().length === 0) {
    throw new AppError(422, 'BUSINESS_RULE_VIOLATION', `El parámetro ${clave} no puede estar vacío.`);
  }
}

export async function updateParameter(
  services: AppServices,
  userId: string,
  clave: string,
  input: UpdateParameterInput
) {
  const current = await services.prisma.parametro.findUnique({ where: { clave } });
  if (!current) {
    throw new NotFoundError('El parámetro no existe.');
  }

  const valor = input.valor.trim();
  assertValidValue(current.tipo, valor, clave);

  return services.uow.run(async (tx) => {
    const updated = await tx.parametro.update({
      where: { clave },
      data: { valor, actualizadoPorId: userId, actualizadoEn: services.clock.now() },
    });
    await recordMovement(tx, {
      entidad: 'PARAMETRO',
      entidadId: clave,
      estadoAnterior: current.valor,
      estadoNuevo: valor,
      usuarioId: userId,
      observacion: current.descripcion,
    });
    return {
      clave: updated.clave,
      valor: updated.valor,
      tipo: updated.tipo,
      descripcion: updated.descripcion,
      actualizadoEn: updated.actualizadoEn.toISOString(),
    };
  });
}
