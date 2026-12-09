import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/shared/config/env.js';

const validBase = {
  NODE_ENV: 'development',
  PORT: '3000',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/labcontrol_dev',
  SESSION_SECRET: 'secreto-super-largo-para-pruebas-de-al-menos-32-caracteres',
  FRONTEND_ORIGIN: '',
  LOG_LEVEL: 'info',
};

describe('parseEnv', () => {
  it('acepta una configuración válida y aplica valores por defecto', () => {
    const env = parseEnv(validBase);
    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3000);
    expect(env.SESSION_ABSOLUTE_HOURS).toBe(8);
    expect(env.SESSION_INACTIVITY_MINUTES).toBe(30);
  });

  it('falla cuando falta DATABASE_URL', () => {
    const { DATABASE_URL: _removed, ...incomplete } = validBase;
    expect(() => parseEnv(incomplete)).toThrow(/DATABASE_URL/);
  });

  it('falla cuando SESSION_SECRET es demasiado corto y no imprime el secreto', () => {
    const shortSecret = 'muy-corto-123';
    let caughtError: Error | undefined;
    try {
      parseEnv({ ...validBase, SESSION_SECRET: shortSecret });
    } catch (err) {
      caughtError = err as Error;
    }
    expect(caughtError).toBeDefined();
    expect(caughtError?.message).toMatch(/SESSION_SECRET/);
    expect(caughtError?.message).not.toContain(shortSecret);
  });

  it('rechaza DATABASE_URL con esquema no PostgreSQL', () => {
    expect(() =>
      parseEnv({ ...validBase, DATABASE_URL: 'mysql://user:pass@localhost:3306/db' })
    ).toThrow(/DATABASE_URL/);
  });
});
