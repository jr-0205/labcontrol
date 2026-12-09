import { Router } from 'express';
import { z } from 'zod';
import { UpdateParameterInputSchema } from '@labcontrol/contracts';
import { requireOperation } from '../../shared/middleware/operation.js';
import { asyncHandler } from '../../shared/http/async-handler.js';
import { parseWith } from '../../shared/http/validate.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AppServices } from '../../shared/services.js';
import { getLimits, listParameters, updateParameter } from './parameters.service.js';

const ClaveParamSchema = z.object({
  clave: z.string().trim().min(1).max(60),
});

export function createParametersRouter(services: AppServices): Router {
  const router = Router();

  router.get(
    '/parameters/limits',
    requireOperation('PARAMETERS_LIMITS'),
    asyncHandler(async (_req, res) => {
      const limits = await getLimits(services);
      res.status(200).json({ limits });
    })
  );

  router.get(
    '/parameters',
    requireOperation('PARAMETERS_LIST'),
    asyncHandler(async (_req, res) => {
      const items = await listParameters(services);
      res.status(200).json({ items });
    })
  );

  router.patch(
    '/parameters/:clave',
    requireOperation('PARAMETERS_UPDATE'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { clave } = parseWith(ClaveParamSchema, req.params);
      const input = parseWith(UpdateParameterInputSchema, req.body);
      const parametro = await updateParameter(services, auth.user.id, clave, input);
      res.status(200).json({ parametro });
    })
  );

  return router;
}
