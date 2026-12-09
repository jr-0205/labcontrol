import { z } from 'zod';
import { PaginationQuerySchema } from './common.js';

export const EstadoEquipoSchema = z.enum(['DISPONIBLE', 'PRESTADO', 'EN_REVISION', 'BAJA']);

export const ListEquipmentQuerySchema = PaginationQuerySchema.extend({
  q: z.string().trim().min(1).max(120).optional(),
  categoriaId: z.string().uuid().optional(),
  estado: EstadoEquipoSchema.optional(),
  onlyAvailable: z.enum(['true', 'false']).optional(),
});

export const CreateCategoryInputSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio.').max(80),
  descripcion: z.string().trim().max(500).optional(),
});

export const UpdateCategoryInputSchema = z
  .object({
    nombre: z.string().trim().min(1).max(80).optional(),
    descripcion: z.string().trim().max(500).optional(),
    activo: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debes indicar al menos un campo para actualizar.',
  });

export const CreateEquipmentInputSchema = z.object({
  codigoInventario: z.string().trim().min(1, 'El código es obligatorio.').max(50),
  nombre: z.string().trim().min(1, 'El nombre es obligatorio.').max(120),
  descripcion: z.string().trim().max(1000).optional(),
  categoriaId: z.string().uuid('La categoría debe ser un UUID válido.'),
});

export const UpdateEquipmentInputSchema = z
  .object({
    nombre: z.string().trim().min(1).max(120).optional(),
    descripcion: z.string().trim().max(1000).optional(),
    categoriaId: z.string().uuid().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debes indicar al menos un campo para actualizar.',
  });

export const DecommissionEquipmentInputSchema = z.object({
  motivo: z.string().trim().min(3, 'El motivo es obligatorio.').max(500),
});

export const CategorySchema = z.object({
  id: z.string().uuid(),
  nombre: z.string(),
  descripcion: z.string().nullable(),
  activo: z.boolean(),
});

export const EquipmentSchema = z.object({
  id: z.string().uuid(),
  codigoInventario: z.string(),
  nombre: z.string(),
  descripcion: z.string().nullable(),
  categoriaId: z.string().uuid(),
  estado: EstadoEquipoSchema,
  activo: z.boolean(),
  motivoBaja: z.string().nullable(),
});

export type EstadoEquipo = z.infer<typeof EstadoEquipoSchema>;
export type ListEquipmentQuery = z.infer<typeof ListEquipmentQuerySchema>;
export type CreateCategoryInput = z.infer<typeof CreateCategoryInputSchema>;
export type UpdateCategoryInput = z.infer<typeof UpdateCategoryInputSchema>;
export type CreateEquipmentInput = z.infer<typeof CreateEquipmentInputSchema>;
export type UpdateEquipmentInput = z.infer<typeof UpdateEquipmentInputSchema>;
export type DecommissionEquipmentInput = z.infer<typeof DecommissionEquipmentInputSchema>;
