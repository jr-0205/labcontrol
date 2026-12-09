import type { RolUsuario } from '@labcontrol/contracts';

export const ROLE_HOME: Record<RolUsuario, string> = {
  ALUMNO: '/catalogo',
  DOCENTE: '/docente/bandeja',
  ENCARGADO: '/prestamos',
  ADMIN: '/admin',
};

export function homeForRole(role: RolUsuario): string {
  return ROLE_HOME[role];
}
