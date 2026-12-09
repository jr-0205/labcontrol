import { z } from 'zod';
import { PaginationQuerySchema } from './common.js';

export const EntidadMovimientoSchema = z.enum(['SOLICITUD', 'EQUIPO', 'PRESTAMO', 'PARAMETRO']);

export const HistoryQuerySchema = PaginationQuerySchema.extend({
  entidad: EntidadMovimientoSchema.optional(),
  entidadId: z.string().trim().min(1).max(64).optional(),
  desde: z.coerce.date().optional(),
  hasta: z.coerce.date().optional(),
});

export const CorrectionInputSchema = z.object({
  observacion: z.string().trim().min(1, 'La observación es obligatoria.').max(1000),
  estadoNuevo: z.string().trim().min(1).max(60).optional(),
});

export const ReportSummaryQuerySchema = z.object({
  desde: z.coerce.date().optional(),
  hasta: z.coerce.date().optional(),
});

export type EntidadMovimiento = z.infer<typeof EntidadMovimientoSchema>;
export type HistoryQuery = z.infer<typeof HistoryQuerySchema>;
export type CorrectionInput = z.infer<typeof CorrectionInputSchema>;
export type ReportSummaryQuery = z.infer<typeof ReportSummaryQuerySchema>;
