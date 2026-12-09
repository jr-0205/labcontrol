import { z } from 'zod';

export const TipoParametroSchema = z.enum(['INT', 'BOOLEAN', 'STRING']);

export const UpdateParameterInputSchema = z.object({
  valor: z.string().trim().min(1, 'El valor es obligatorio.').max(120),
});

export const ParameterSchema = z.object({
  clave: z.string(),
  valor: z.string(),
  tipo: TipoParametroSchema,
  descripcion: z.string(),
  actualizadoEn: z.string(),
});

export const ParameterLimitsSchema = z.object({
  maxEquiposPorSolicitud: z.number().int().positive(),
  maxSolicitudesActivasAlumno: z.number().int().positive(),
  horasHabilesCaducidad: z.number().int().positive(),
  diasHabilesLunVie: z.boolean(),
});

export type TipoParametro = z.infer<typeof TipoParametroSchema>;
export type UpdateParameterInput = z.infer<typeof UpdateParameterInputSchema>;
export type ParameterLimits = z.infer<typeof ParameterLimitsSchema>;
