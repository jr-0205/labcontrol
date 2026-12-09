import { z } from 'zod';

export const UuidSchema = z.string().uuid('El identificador debe ser un UUID válido.');

export const IdParamSchema = z.object({ id: UuidSchema });

export const PaginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export type IdParam = z.infer<typeof IdParamSchema>;
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
