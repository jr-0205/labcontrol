import { Router } from 'express';
import {
  AnnulRequestInputSchema,
  CreateRequestInputSchema,
  DecisionInputSchema,
  IdParamSchema,
  ListRequestsQuerySchema,
  ReassignRequestInputSchema,
  RejectRequestInputSchema,
} from '@labcontrol/contracts';
import { requireOperation } from '../../shared/middleware/operation.js';
import { asyncHandler } from '../../shared/http/async-handler.js';
import { parseWith } from '../../shared/http/validate.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AppServices } from '../../shared/services.js';
import {
  annulRequest,
  authorizeRequest,
  cancelRequest,
  createRequest,
  getRequest,
  listRequests,
  reassignRequest,
  rejectRequest,
} from './requests.service.js';

export function createRequestsRouter(services: AppServices): Router {
  const router = Router();

  router.get(
    '/requests',
    requireOperation('REQUESTS_LIST'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const query = parseWith(ListRequestsQuerySchema, req.query);
      const result = await listRequests(services, auth, query);
      res.status(200).json(result);
    })
  );

  router.get(
    '/requests/:id',
    requireOperation('REQUESTS_GET'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { id } = parseWith(IdParamSchema, req.params);
      const solicitud = await getRequest(services, auth, id);
      res.status(200).json({ solicitud });
    })
  );

  router.post(
    '/requests',
    requireOperation('REQUESTS_CREATE'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const input = parseWith(CreateRequestInputSchema, req.body);
      const solicitud = await createRequest(services, auth, input);
      res.status(201).json({ solicitud });
    })
  );

  router.post(
    '/requests/:id/cancel',
    requireOperation('REQUESTS_CANCEL'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(DecisionInputSchema, req.body ?? {});
      const solicitud = await cancelRequest(services, auth, id, input);
      res.status(200).json({ solicitud });
    })
  );

  router.post(
    '/requests/:id/authorize',
    requireOperation('REQUESTS_AUTHORIZE'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(DecisionInputSchema, req.body ?? {});
      const solicitud = await authorizeRequest(services, auth, id, input);
      res.status(200).json({ solicitud });
    })
  );

  router.post(
    '/requests/:id/reject',
    requireOperation('REQUESTS_REJECT'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(RejectRequestInputSchema, req.body);
      const solicitud = await rejectRequest(services, auth, id, input);
      res.status(200).json({ solicitud });
    })
  );

  router.post(
    '/requests/:id/annul',
    requireOperation('REQUESTS_ANNUL'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(AnnulRequestInputSchema, req.body);
      const solicitud = await annulRequest(services, auth, id, input);
      res.status(200).json({ solicitud });
    })
  );

  router.post(
    '/requests/:id/reassign',
    requireOperation('REQUESTS_REASSIGN'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(ReassignRequestInputSchema, req.body);
      const solicitud = await reassignRequest(services, auth, id, input);
      res.status(200).json({ solicitud });
    })
  );

  return router;
}
