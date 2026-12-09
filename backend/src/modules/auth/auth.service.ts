import { AppError, UnauthorizedError } from '../../shared/errors/app-error.js';
import { hashPassword, verifyPassword } from '../../shared/auth/password.js';
import {
  createSession,
  deleteSessionsForUser,
  type CreatedSession,
} from '../../shared/auth/session.js';
import type { ChangePasswordInput, LoginInput, AuthUser } from '@labcontrol/contracts';
import type { AppServices } from '../../shared/services.js';

export interface LoginResult extends CreatedSession {
  user: AuthUser;
}

export async function login(
  services: AppServices,
  input: LoginInput
): Promise<LoginResult> {
  const usuario = await services.prisma.usuario.findUnique({ where: { email: input.email } });

  if (!usuario) {
    throw new UnauthorizedError('Credenciales inválidas.');
  }

  if (!usuario.activo) {
    throw new UnauthorizedError('El usuario está desactivado.', 'USER_INACTIVE');
  }

  const validPassword = await verifyPassword(usuario.passwordHash, input.password);
  if (!validPassword) {
    throw new UnauthorizedError('Credenciales inválidas.');
  }

  const session = await createSession(services.prisma, usuario.id, services.clock, services.session);

  return {
    ...session,
    user: {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
      activo: usuario.activo,
    },
  };
}

export async function changeOwnPassword(
  services: AppServices,
  userId: string,
  input: ChangePasswordInput
): Promise<void> {
  const usuario = await services.prisma.usuario.findUnique({ where: { id: userId } });
  if (!usuario) {
    throw new UnauthorizedError();
  }

  const valid = await verifyPassword(usuario.passwordHash, input.currentPassword);
  if (!valid) {
    throw new AppError(422, 'BUSINESS_RULE_VIOLATION', 'La contraseña actual no es correcta.');
  }

  const passwordHash = await hashPassword(input.newPassword);
  await services.prisma.usuario.update({ where: { id: userId }, data: { passwordHash } });
}

export async function logoutEverywhere(services: AppServices, userId: string): Promise<void> {
  await deleteSessionsForUser(services.prisma, userId);
}
