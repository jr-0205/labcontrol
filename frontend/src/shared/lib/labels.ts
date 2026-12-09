import type {
  EntidadMovimiento,
  EstadoDevolucionEquipo,
  EstadoEquipo,
  EstadoPrestamo,
  EstadoSolicitud,
  RolUsuario,
  SeveridadIncidencia,
} from '@labcontrol/contracts';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export const ROLE_LABEL: Record<RolUsuario, string> = {
  ALUMNO: 'Alumno',
  DOCENTE: 'Docente',
  ENCARGADO: 'Encargado',
  ADMIN: 'Administrador',
};

export const EQUIPMENT_STATE: Record<EstadoEquipo, { label: string; tone: BadgeTone }> = {
  DISPONIBLE: { label: 'Disponible', tone: 'success' },
  PRESTADO: { label: 'Prestado', tone: 'info' },
  EN_REVISION: { label: 'En revisión', tone: 'warning' },
  BAJA: { label: 'Baja', tone: 'neutral' },
};

export const REQUEST_STATE: Record<EstadoSolicitud, { label: string; tone: BadgeTone }> = {
  PENDIENTE: { label: 'Pendiente', tone: 'warning' },
  AUTORIZADA: { label: 'Autorizada', tone: 'success' },
  RECHAZADA: { label: 'Rechazada', tone: 'danger' },
  CANCELADA: { label: 'Cancelada', tone: 'neutral' },
  VENCIDA: { label: 'Vencida', tone: 'danger' },
  EN_PRESTAMO: { label: 'En préstamo', tone: 'info' },
  DEVUELTA: { label: 'Devuelta', tone: 'success' },
  DEVUELTA_CON_DANO: { label: 'Devuelta con daño', tone: 'warning' },
};

export const LOAN_STATE: Record<EstadoPrestamo, { label: string; tone: BadgeTone }> = {
  ACTIVO: { label: 'Activo', tone: 'info' },
  CERRADO: { label: 'Cerrado', tone: 'success' },
};

export const RETURN_STATE: Record<EstadoDevolucionEquipo, { label: string; tone: BadgeTone }> = {
  CONFORME: { label: 'Conforme', tone: 'success' },
  DANADO: { label: 'Dañado', tone: 'danger' },
};

export const SEVERITY: Record<SeveridadIncidencia, { label: string; tone: BadgeTone }> = {
  BAJA: { label: 'Baja', tone: 'neutral' },
  MEDIA: { label: 'Media', tone: 'warning' },
  ALTA: { label: 'Alta', tone: 'danger' },
};

export const ENTITY_LABEL: Record<EntidadMovimiento, string> = {
  SOLICITUD: 'Solicitud',
  EQUIPO: 'Equipo',
  PRESTAMO: 'Préstamo',
  PARAMETRO: 'Parámetro',
};

export function labelForState(state: string): { label: string; tone: BadgeTone } {
  const found =
    (REQUEST_STATE as Record<string, { label: string; tone: BadgeTone }>)[state] ??
    (EQUIPMENT_STATE as Record<string, { label: string; tone: BadgeTone }>)[state] ??
    (LOAN_STATE as Record<string, { label: string; tone: BadgeTone }>)[state];
  if (found) return found;
  return { label: state.replaceAll('_', ' ').toLowerCase(), tone: 'neutral' };
}
