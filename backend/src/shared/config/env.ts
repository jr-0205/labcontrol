import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL es obligatoria')
    .refine(
      (val) => val.startsWith('postgres://') || val.startsWith('postgresql://'),
      'DATABASE_URL debe iniciar con postgres:// o postgresql://'
    ),
  MIGRATION_DATABASE_URL: z
    .string()
    .refine(
      (val) => val.startsWith('postgres://') || val.startsWith('postgresql://'),
      'MIGRATION_DATABASE_URL debe iniciar con postgres:// o postgresql://'
    )
    .optional(),
  SESSION_SECRET: z
    .string()
    .min(32, 'SESSION_SECRET debe tener al menos 32 caracteres'),
  FRONTEND_ORIGIN: z
    .union([z.literal(''), z.string().url('FRONTEND_ORIGIN debe ser una URL válida')])
    .default(''),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  SESSION_ABSOLUTE_HOURS: z.coerce.number().int().min(1).max(72).default(8),
  SESSION_INACTIVITY_MINUTES: z.coerce.number().int().min(5).max(480).default(30),
});

export type AppEnv = z.infer<typeof envSchema>;

/**
 * Valida las variables de entorno sin exponer valores secretos en el mensaje de error.
 */
export function parseEnv(source: Record<string, string | undefined>): AppEnv {
  const normalized = {
    ...source,
    MIGRATION_DATABASE_URL:
      source.MIGRATION_DATABASE_URL === '' ? undefined : source.MIGRATION_DATABASE_URL,
  };

  const result = envSchema.safeParse(normalized);
  if (!result.success) {
    const invalidFields = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuración de entorno inválida -> ${invalidFields}`);
  }

  return result.data;
}
