import { randomBytes } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import type { Clock } from '../clock.js';
import type { AuthUser } from './context.js';

export const SESSION_COOKIE_NAME = 'labcontrol_sid';

export interface SessionConfig {
  absoluteHours: number;
  inactivityMinutes: number;
  secure: boolean;
}

export interface CreatedSession {
  id: string;
  csrfToken: string;
  expiraEn: Date;
}

export type SessionLoadResult =
  | { ok: true; session: { id: string; csrfToken: string }; user: AuthUser }
  | { ok: false; reason: 'UNAUTHORIZED' | 'SESSION_EXPIRED' | 'USER_INACTIVE' };

function newToken(): string {
  return randomBytes(32).toString('hex');
}

export async function createSession(
  prisma: PrismaClient,
  usuarioId: string,
  clock: Clock,
  config: SessionConfig
): Promise<CreatedSession> {
  const now = clock.now();
  const id = newToken();
  const csrfToken = newToken();
  const expiraEn = new Date(now.getTime() + config.absoluteHours * 3_600_000);
  await prisma.sesion.create({
    data: { id, usuarioId, csrfToken, creadoEn: now, ultimaActividad: now, expiraEn },
  });
  return { id, csrfToken, expiraEn };
}

export async function loadSession(
  prisma: PrismaClient,
  sessionId: string,
  clock: Clock,
  config: SessionConfig
): Promise<SessionLoadResult> {
  const existing = await prisma.sesion.findUnique({
    where: { id: sessionId },
    include: { usuario: true },
  });

  if (!existing) {
    return { ok: false, reason: 'UNAUTHORIZED' };
  }

  if (!existing.usuario.activo) {
    await prisma.sesion.deleteMany({ where: { id: sessionId } });
    return { ok: false, reason: 'USER_INACTIVE' };
  }

  const now = clock.now();
  const absoluteExpired = now.getTime() >= existing.expiraEn.getTime();
  const inactivityExpired =
    now.getTime() - existing.ultimaActividad.getTime() > config.inactivityMinutes * 60_000;

  if (absoluteExpired || inactivityExpired) {
    await prisma.sesion.deleteMany({ where: { id: sessionId } });
    return { ok: false, reason: 'SESSION_EXPIRED' };
  }

  await prisma.sesion.update({ where: { id: sessionId }, data: { ultimaActividad: now } });

  return {
    ok: true,
    session: { id: existing.id, csrfToken: existing.csrfToken },
    user: {
      id: existing.usuario.id,
      nombre: existing.usuario.nombre,
      email: existing.usuario.email,
      rol: existing.usuario.rol,
      activo: existing.usuario.activo,
    },
  };
}

export async function deleteSession(prisma: PrismaClient, sessionId: string): Promise<void> {
  await prisma.sesion.deleteMany({ where: { id: sessionId } });
}

export async function deleteSessionsForUser(
  prisma: PrismaClient,
  usuarioId: string
): Promise<void> {
  await prisma.sesion.deleteMany({ where: { usuarioId } });
}
