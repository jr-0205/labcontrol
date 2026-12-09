import { Router } from 'express';
import {
  DeliverLoanInputSchema,
  IdParamSchema,
  ReturnLoanInputSchema,
  ReviewEquipmentInputSchema,
} from '@labcontrol/contracts';
import { requireOperation } from '../../shared/middleware/operation.js';
import { asyncHandler } from '../../shared/http/async-handler.js';
import { parseWith } from '../../shared/http/validate.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AppServices } from '../../shared/services.js';
import { deliverLoan, listLoans, returnLoan, reviewEquipment } from './loans.service.js';

export function createLoansRouter(services: AppServices): Router {
  const router = Router();

  router.get(
    '/loans',
    requireOperation('LOANS_LIST'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const items = await listLoans(services, auth);
      res.status(200).json({ items });
    })
  );

  router.post(
    '/loans/deliver',
    requireOperation('LOANS_DELIVER'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const input = parseWith(DeliverLoanInputSchema, req.body);
      const prestamo = await deliverLoan(services, auth, input);
      res.status(201).json({ prestamo });
    })
  );

  router.post(
    '/loans/:id/return',
    requireOperation('LOANS_RETURN'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(ReturnLoanInputSchema, req.body);
      const prestamo = await returnLoan(services, auth, id, input);
      res.status(200).json({ prestamo });
    })
  );

  router.post(
    '/equipment/:id/review',
    requireOperation('EQUIPMENT_REVIEW'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(ReviewEquipmentInputSchema, req.body);
      const equipo = await reviewEquipment(services, auth, id, input);
      res.status(200).json({ equipo });
    })
  );

  return router;
}
