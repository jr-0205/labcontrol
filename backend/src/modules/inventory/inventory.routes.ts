import { Router } from 'express';
import {
  CreateCategoryInputSchema,
  CreateEquipmentInputSchema,
  DecommissionEquipmentInputSchema,
  IdParamSchema,
  ListEquipmentQuerySchema,
  UpdateCategoryInputSchema,
  UpdateEquipmentInputSchema,
} from '@labcontrol/contracts';
import { requireOperation } from '../../shared/middleware/operation.js';
import { asyncHandler } from '../../shared/http/async-handler.js';
import { parseWith } from '../../shared/http/validate.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AppServices } from '../../shared/services.js';
import {
  createCategory,
  createEquipment,
  decommissionEquipment,
  getEquipment,
  listCategories,
  listEquipment,
  updateCategory,
  updateEquipment,
} from './inventory.service.js';

export function createInventoryRouter(services: AppServices): Router {
  const router = Router();

  router.get(
    '/categories',
    requireOperation('CATEGORIES_LIST'),
    asyncHandler(async (_req, res) => {
      const items = await listCategories(services);
      res.status(200).json({ items });
    })
  );

  router.post(
    '/categories',
    requireOperation('CATEGORIES_CREATE'),
    asyncHandler(async (req, res) => {
      const input = parseWith(CreateCategoryInputSchema, req.body);
      const categoria = await createCategory(services, input);
      res.status(201).json({ categoria });
    })
  );

  router.patch(
    '/categories/:id',
    requireOperation('CATEGORIES_UPDATE'),
    asyncHandler(async (req, res) => {
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(UpdateCategoryInputSchema, req.body);
      const categoria = await updateCategory(services, id, input);
      res.status(200).json({ categoria });
    })
  );

  router.get(
    '/equipment',
    requireOperation('EQUIPMENT_LIST'),
    asyncHandler(async (req, res) => {
      const query = parseWith(ListEquipmentQuerySchema, req.query);
      const result = await listEquipment(services, query);
      res.status(200).json(result);
    })
  );

  router.get(
    '/equipment/:id',
    requireOperation('EQUIPMENT_GET'),
    asyncHandler(async (req, res) => {
      const { id } = parseWith(IdParamSchema, req.params);
      const equipo = await getEquipment(services, id);
      res.status(200).json({ equipo });
    })
  );

  router.post(
    '/equipment',
    requireOperation('EQUIPMENT_CREATE'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const input = parseWith(CreateEquipmentInputSchema, req.body);
      const equipo = await createEquipment(services, auth.user.id, input);
      res.status(201).json({ equipo });
    })
  );

  router.patch(
    '/equipment/:id',
    requireOperation('EQUIPMENT_UPDATE'),
    asyncHandler(async (req, res) => {
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(UpdateEquipmentInputSchema, req.body);
      const equipo = await updateEquipment(services, id, input);
      res.status(200).json({ equipo });
    })
  );

  router.post(
    '/equipment/:id/decommission',
    requireOperation('EQUIPMENT_DECOMMISSION'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new UnauthorizedError();
      }
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(DecommissionEquipmentInputSchema, req.body);
      const equipo = await decommissionEquipment(services, auth.user.id, id, input.motivo);
      res.status(200).json({ equipo });
    })
  );

  return router;
}
