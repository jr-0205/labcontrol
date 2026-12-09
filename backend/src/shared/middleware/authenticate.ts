import type { PrismaClient } from '@prisma/client';
import type { Clock } from '../clock.js';
import { SESSION_COOKIE_NAME, loadSession, type SessionConfig } from '../auth/session.js';
import { UnauthorizedError } from '../errors/app-error.js';
import { parseCookies } from '../http/cookies.js';
import { asyncHandler } from '../http/async-handler.js';

export interface AuthenticateDeps {
  prisma: PrismaClient;
  clock: Clock;
  session: SessionConfig;
}

export function createAuthenticate(deps: AuthenticateDeps) {
  return asyncHandler(async (req, _res, next) => {
    const cookies = parseCookies(req.headers.cookie);
    const sessionId = cookies[SESSION_COOKIE_NAME];
    if (!sessionId) {
      throw new UnauthorizedError('Debes iniciar sesión.');
    }

    const result = await loadSession(deps.prisma, sessionId, deps.clock, deps.session);
    if (!result.ok) {
      if (result.reason === 'USER_INACTIVE') {
        throw new UnauthorizedError('El usuario está desactivado.', 'USER_INACTIVE');
      }
      if (result.reason === 'SESSION_EXPIRED') {
        throw new UnauthorizedError('La sesión expiró. Vuelve a iniciar sesión.', 'SESSION_EXPIRED');
      }
      throw new UnauthorizedError('Debes iniciar sesión.');
    }

    req.auth = {
      user: result.user,
      csrfToken: result.session.csrfToken,
      sessionId: result.session.id,
    };
    next();
  });
}
