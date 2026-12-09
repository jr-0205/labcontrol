import { Router } from 'express';
import {
  CorrectionInputSchema,
  HistoryQuerySchema,
  IdParamSchema,
  ReportSummaryQuerySchema,
} from '@labcontrol/contracts';
import { requireOperation } from '../../shared/middleware/operation.js';
import { asyncHandler } from '../../shared/http/async-handler.js';
import { parseWith } from '../../shared/http/validate.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AppServices } from '../../shared/services.js';
import { correctMovement, listMovements, summaryReport } from './history.service.js';

export function createHistoryRouter(services: AppServices): Router {
  const router = Router();

  router.get(
    '/history',
    requireOperation('HISTORY_LIST'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const query = parseWith(HistoryQuerySchema, req.query);
      const result = await listMovements(services, auth, query);
      res.status(200).json(result);
    })
  );

  router.post(
    '/history/:id/correction',
    requireOperation('HISTORY_CORRECTION'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(CorrectionInputSchema, req.body);
      const movimiento = await correctMovement(services, auth, id, input);
      res.status(201).json({ movimiento });
    })
  );

  router.get(
    '/reports/summary',
    requireOperation('REPORTS_SUMMARY'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const query = parseWith(ReportSummaryQuerySchema, req.query);
      const reporte = await summaryReport(services, auth, query);
      res.status(200).json({ reporte });
    })
  );

  return router;
}
