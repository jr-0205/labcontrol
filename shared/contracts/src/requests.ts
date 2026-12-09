import { z } from 'zod';
import { PaginationQuerySchema } from './common.js';

export const EstadoSolicitudSchema = z.enum([
  'PENDIENTE',
  'AUTORIZADA',
  'RECHAZADA',
  'CANCELADA',
  'VENCIDA',
  'EN_PRESTAMO',
  'DEVUELTA',
  'DEVUELTA_CON_DANO',
]);

export const CreateRequestInputSchema = z.object({
  equipoIds: z
    .array(z.string().uuid())
    .min(1, 'Debes seleccionar al menos un equipo.')
    .max(20),
  motivo: z.string().trim().min(5, 'Describe el motivo (mínimo 5 caracteres).').max(1000),
  fechaDevolucionPrevista: z.coerce.date(),
});

export const DecisionInputSchema = z.object({
  observacion: z.string().trim().max(1000).optional(),
});

export const RejectRequestInputSchema = z.object({
  observacion: z.string().trim().min(1, 'La observación es obligatoria para rechazar.').max(1000),
});

export const AnnulRequestInputSchema = z.object({
  motivo: z.string().trim().min(1, 'El motivo es obligatorio para anular.').max(1000),
});

export const ReassignRequestInputSchema = z.object({
  docenteId: z.string().uuid('El docente debe ser un UUID válido.'),
});

export const ListRequestsQuerySchema = PaginationQuerySchema.extend({
  estado: EstadoSolicitudSchema.optional(),
  alumnoId: z.string().uuid().optional(),
  grupoId: z.string().uuid().optional(),
  q: z.string().trim().min(1).max(120).optional(),
});

export type EstadoSolicitud = z.infer<typeof EstadoSolicitudSchema>;
export type CreateRequestInput = z.infer<typeof CreateRequestInputSchema>;
export type DecisionInput = z.infer<typeof DecisionInputSchema>;
export type RejectRequestInput = z.infer<typeof RejectRequestInputSchema>;
export type AnnulRequestInput = z.infer<typeof AnnulRequestInputSchema>;
export type ReassignRequestInput = z.infer<typeof ReassignRequestInputSchema>;
export type ListRequestsQuery = z.infer<typeof ListRequestsQuerySchema>;
