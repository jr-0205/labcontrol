import { z } from 'zod';
import { RolUsuarioSchema } from './roles.js';
import { PaginationQuerySchema } from './common.js';

export const ListUsersQuerySchema = PaginationQuerySchema.extend({
  rol: RolUsuarioSchema.optional(),
  activo: z.enum(['true', 'false']).optional(),
  q: z.string().trim().min(1).max(120).optional(),
});

export const CreateUserInputSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio.').max(120),
  email: z.string().trim().toLowerCase().email('El correo no es válido.').max(160),
  rol: RolUsuarioSchema,
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.').max(200),
  activo: z.boolean().optional(),
});

export const UpdateUserInputSchema = z
  .object({
    nombre: z.string().trim().min(1).max(120).optional(),
    rol: RolUsuarioSchema.optional(),
    activo: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debes indicar al menos un campo para actualizar.',
  });

export const CreateGroupInputSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre del grupo es obligatorio.').max(80),
  docenteId: z.string().uuid('El docente debe ser un UUID válido.'),
});

export const UpdateGroupStudentsInputSchema = z.object({
  alumnoIds: z.array(z.string().uuid()).max(500),
});

export const UserSummarySchema = z.object({
  id: z.string().uuid(),
  nombre: z.string(),
  email: z.string().email(),
  rol: RolUsuarioSchema,
  activo: z.boolean(),
});

export const GroupSummarySchema = z.object({
  id: z.string().uuid(),
  nombre: z.string(),
  activo: z.boolean(),
  docente: UserSummarySchema,
  totalAlumnos: z.number().int(),
});

export type ListUsersQuery = z.infer<typeof ListUsersQuerySchema>;
export type CreateUserInput = z.infer<typeof CreateUserInputSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserInputSchema>;
export type CreateGroupInput = z.infer<typeof CreateGroupInputSchema>;
export type UpdateGroupStudentsInput = z.infer<typeof UpdateGroupStudentsInputSchema>;
export type UserSummary = z.infer<typeof UserSummarySchema>;
export type GroupSummary = z.infer<typeof GroupSummarySchema>;
