import { z } from 'zod';
import { RolUsuarioSchema } from './roles.js';

export const LoginInputSchema = z.object({
  email: z.string().trim().toLowerCase().email('El correo no es válido.').max(160),
  password: z.string().min(1, 'La contraseña es obligatoria.').max(200),
});

export const ChangePasswordInputSchema = z.object({
  currentPassword: z.string().min(1, 'La contraseña actual es obligatoria.').max(200),
  newPassword: z
    .string()
    .min(8, 'La nueva contraseña debe tener al menos 8 caracteres.')
    .max(200),
});

export const AuthUserSchema = z.object({
  id: z.string().uuid(),
  nombre: z.string(),
  email: z.string().email(),
  rol: RolUsuarioSchema,
  activo: z.boolean(),
});

export const AuthMeResponseSchema = z.object({
  user: AuthUserSchema,
  csrfToken: z.string().min(1),
});

export const LoginResponseSchema = AuthMeResponseSchema;

export type LoginInput = z.infer<typeof LoginInputSchema>;
export type ChangePasswordInput = z.infer<typeof ChangePasswordInputSchema>;
export type AuthUser = z.infer<typeof AuthUserSchema>;
export type AuthMeResponse = z.infer<typeof AuthMeResponseSchema>;
export type LoginResponse = z.infer<typeof LoginResponseSchema>;
