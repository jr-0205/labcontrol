import type { ApiErrorDetail } from '@labcontrol/contracts';
import type { ZodError, ZodType } from 'zod';
import { ValidationFormatError } from '../errors/app-error.js';

function toDetails(error: ZodError): ApiErrorDetail[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
}

export function parseWith<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationFormatError(undefined, toDetails(result.error));
  }
  return result.data;
}
