import { z } from 'zod';

export const ROLES = ['ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN'] as const;
export type RolUsuario = (typeof ROLES)[number];

export const SCOPES = ['own', 'grupo', 'global_operativo', 'global'] as const;
export type AlcanceOperacion = (typeof SCOPES)[number];

export const RolUsuarioSchema = z.enum(ROLES);
