import { Router } from 'express';
import {
  CreateIncidentInputSchema,
  IdParamSchema,
  ListIncidentsQuerySchema,
  ValidateIncidentInputSchema,
} from '@labcontrol/contracts';
import { requireOperation } from '../../shared/middleware/operation.js';
import { asyncHandler } from '../../shared/http/async-handler.js';
import { parseWith } from '../../shared/http/validate.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AppServices } from '../../shared/services.js';
import { createIncident, listIncidents, validateIncident } from './incidents.service.js';

export function createIncidentsRouter(services: AppServices): Router {
  const router = Router();

  router.get(
    '/incidents',
    requireOperation('INCIDENTS_LIST'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const query = parseWith(ListIncidentsQuerySchema, req.query);
      const result = await listIncidents(services, auth, query);
      res.status(200).json(result);
    })
  );

  router.post(
    '/incidents',
    requireOperation('INCIDENTS_CREATE'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const input = parseWith(CreateIncidentInputSchema, req.body);
      const incidencia = await createIncident(services, auth, input);
      res.status(201).json({ incidencia });
    })
  );

  router.post(
    '/incidents/:id/validate',
    requireOperation('INCIDENTS_VALIDATE'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(ValidateIncidentInputSchema, req.body);
      const incidencia = await validateIncident(services, auth, id, input);
      res.status(200).json({ incidencia });
    })
  );

  return router;
}
