import { Router, type RequestHandler } from 'express';
import { ChangePasswordInputSchema, LoginInputSchema } from '@labcontrol/contracts';
import { AppError, UnauthorizedError } from '../../shared/errors/app-error.js';
import { asyncHandler } from '../../shared/http/async-handler.js';
import { clearCookie, serializeCookie } from '../../shared/http/cookies.js';
import { parseWith } from '../../shared/http/validate.js';
import { createRateLimiter } from '../../shared/middleware/rate-limit.js';
import { SESSION_COOKIE_NAME, deleteSession } from '../../shared/auth/session.js';
import type { AppServices } from '../../shared/services.js';
import { changeOwnPassword, login } from './auth.service.js';

export interface AuthGuards {
  authenticate: RequestHandler;
  csrf: RequestHandler;
}

export function createAuthRouter(services: AppServices, guards: AuthGuards): Router {
  const router = Router();
  const limiter = createRateLimiter({ windowMs: 15 * 60_000, max: 20 });

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const input = parseWith(LoginInputSchema, req.body);
      const key = `${req.ip ?? 'ip'}:${input.email}`;
      const check = limiter.check(key, services.clock.now().getTime());
      if (!check.allowed) {
        res.setHeader('Retry-After', String(check.retryAfterSeconds));
        throw new AppError(429, 'RATE_LIMITED', 'Demasiados intentos. Intenta más tarde.');
      }

      const result = await login(services, input);
      limiter.reset(key);

      res.setHeader(
        'Set-Cookie',
        serializeCookie(SESSION_COOKIE_NAME, result.id, {
          httpOnly: true,
          secure: services.session.secure,
          sameSite: 'Lax',
          path: '/',
          maxAgeSeconds: services.session.absoluteHours * 3600,
        })
      );
      res.status(200).json({ user: result.user, csrfToken: result.csrfToken });
    })
  );

  router.use(guards.authenticate);

  router.get('/me', (req, res) => {
    const auth = req.auth;
    if (!auth) {
      throw new UnauthorizedError();
    }
    res.status(200).json({ user: auth.user, csrfToken: auth.csrfToken });
  });

  router.use(guards.csrf);

  router.post(
    '/logout',
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      await deleteSession(services.prisma, auth.sessionId);
      res.setHeader(
        'Set-Cookie',
        clearCookie(SESSION_COOKIE_NAME, {
          httpOnly: true,
          secure: services.session.secure,
          sameSite: 'Lax',
          path: '/',
        })
      );
      res.status(200).json({ status: 'ok' });
    })
  );

  router.patch(
    '/password',
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const input = parseWith(ChangePasswordInputSchema, req.body);
      await changeOwnPassword(services, auth.user.id, input);
      res.status(200).json({ status: 'ok' });
    })
  );

  return router;
}
