import { z } from 'zod';

export const ERROR_CODES = [
  'VALIDATION_FORMAT_ERROR',
  'UNAUTHORIZED',
  'SESSION_EXPIRED',
  'USER_INACTIVE',
  'FORBIDDEN',
  'CSRF_INVALID',
  'NOT_FOUND',
  'CONFLICT_STATE',
  'CONFLICT_ACTIVE_REQUEST_LIMIT',
  'CONFLICT_DUPLICATE',
  'CONFLICT_ACTIVE_LOAN',
  'CONFLICT_CONCURRENCY',
  'BUSINESS_RULE_VIOLATION',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
  'SERVICE_UNAVAILABLE',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export const ApiErrorDetailSchema = z.object({
  field: z.string().optional(),
  message: z.string(),
});

export const ApiErrorResponseSchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    requestId: z.string(),
    details: z.array(ApiErrorDetailSchema).optional(),
  }),
});

export type ApiErrorDetail = z.infer<typeof ApiErrorDetailSchema>;
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
