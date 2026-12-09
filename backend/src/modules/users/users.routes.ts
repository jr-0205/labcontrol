import { Router } from 'express';
import {
  CreateGroupInputSchema,
  CreateUserInputSchema,
  IdParamSchema,
  ListUsersQuerySchema,
  UpdateGroupStudentsInputSchema,
  UpdateUserInputSchema,
} from '@labcontrol/contracts';
import { requireOperation } from '../../shared/middleware/operation.js';
import { asyncHandler } from '../../shared/http/async-handler.js';
import { parseWith } from '../../shared/http/validate.js';
import type { AppServices } from '../../shared/services.js';
import {
  createGroup,
  createUser,
  listGroups,
  listUsers,
  updateGroupStudents,
  updateUser,
} from './users.service.js';

export function createUsersRouter(services: AppServices): Router {
  const router = Router();

  router.get(
    '/users',
    requireOperation('USERS_LIST'),
    asyncHandler(async (_req, res) => {
      const query = parseWith(ListUsersQuerySchema, _req.query);
      const result = await listUsers(services, query);
      res.status(200).json(result);
    })
  );

  router.post(
    '/users',
    requireOperation('USERS_CREATE'),
    asyncHandler(async (req, res) => {
      const input = parseWith(CreateUserInputSchema, req.body);
      const user = await createUser(services, input);
      res.status(201).json({ user });
    })
  );

  router.patch(
    '/users/:id',
    requireOperation('USERS_UPDATE'),
    asyncHandler(async (req, res) => {
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(UpdateUserInputSchema, req.body);
      const user = await updateUser(services, id, input);
      res.status(200).json({ user });
    })
  );

  router.get(
    '/groups',
    requireOperation('GROUPS_LIST'),
    asyncHandler(async (req, res) => {
      const auth = req.auth;
      if (!auth) {
        throw new Error('Contexto de autenticación ausente.');
      }
      const groups = await listGroups(services, auth);
      res.status(200).json({ items: groups });
    })
  );

  router.post(
    '/groups',
    requireOperation('GROUPS_CREATE'),
    asyncHandler(async (req, res) => {
      const input = parseWith(CreateGroupInputSchema, req.body);
      const group = await createGroup(services, input);
      res.status(201).json({ group });
    })
  );

  router.put(
    '/groups/:id/students',
    requireOperation('GROUPS_STUDENTS_UPDATE'),
    asyncHandler(async (req, res) => {
      const { id } = parseWith(IdParamSchema, req.params);
      const input = parseWith(UpdateGroupStudentsInputSchema, req.body);
      const group = await updateGroupStudents(services, id, input);
      res.status(200).json({ group });
    })
  );

  return router;
}
