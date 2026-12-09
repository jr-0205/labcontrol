import { z } from 'zod';
import { PaginationQuerySchema } from './common.js';

export const SeveridadIncidenciaSchema = z.enum(['BAJA', 'MEDIA', 'ALTA']);

export const CreateIncidentInputSchema = z.object({
  equipoId: z.string().uuid(),
  prestamoId: z.string().uuid().optional(),
  descripcion: z.string().trim().min(5, 'Describe la incidencia (mínimo 5 caracteres).').max(1000),
  severidad: SeveridadIncidenciaSchema,
});

export const ValidateIncidentInputSchema = z.object({
  observacion: z.string().trim().min(1, 'La observación es obligatoria.').max(1000),
});

export const ListIncidentsQuerySchema = PaginationQuerySchema.extend({
  equipoId: z.string().uuid().optional(),
  validada: z.enum(['true', 'false']).optional(),
});

export type SeveridadIncidencia = z.infer<typeof SeveridadIncidenciaSchema>;
export type CreateIncidentInput = z.infer<typeof CreateIncidentInputSchema>;
export type ValidateIncidentInput = z.infer<typeof ValidateIncidentInputSchema>;
export type ListIncidentsQuery = z.infer<typeof ListIncidentsQuerySchema>;
