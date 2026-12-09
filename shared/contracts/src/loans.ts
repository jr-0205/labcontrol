import { z } from 'zod';

export const EstadoPrestamoSchema = z.enum(['ACTIVO', 'CERRADO']);
export const EstadoDevolucionEquipoSchema = z.enum(['CONFORME', 'DANADO']);

export const DeliverLoanInputSchema = z.object({
  solicitudId: z.string().uuid('La solicitud debe ser un UUID válido.'),
});

export const ReturnLoanItemSchema = z.object({
  equipoId: z.string().uuid(),
  estadoDevolucion: EstadoDevolucionEquipoSchema,
  observacion: z.string().trim().max(1000).optional(),
});

export const ReturnLoanInputSchema = z.object({
  items: z.array(ReturnLoanItemSchema).min(1, 'Debes registrar al menos un equipo.'),
  observacion: z.string().trim().max(1000).optional(),
});

export const ReviewEquipmentInputSchema = z.object({
  decision: z.enum(['DISPONIBLE', 'BAJA']),
  observacion: z.string().trim().min(1, 'La observación es obligatoria.').max(1000),
});

export type EstadoPrestamo = z.infer<typeof EstadoPrestamoSchema>;
export type EstadoDevolucionEquipo = z.infer<typeof EstadoDevolucionEquipoSchema>;
export type DeliverLoanInput = z.infer<typeof DeliverLoanInputSchema>;
export type ReturnLoanInput = z.infer<typeof ReturnLoanInputSchema>;
export type ReviewEquipmentInput = z.infer<typeof ReviewEquipmentInputSchema>;
