import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/create-app.js';
import { createLogger } from '../../src/shared/logging/logger.js';

describe('GET /api/health y manejo base de errores', () => {
  const logger = createLogger('silent', 'test');

  it('responde 200 cuando la base de datos está disponible', async () => {
    const app = createApp({
      logger,
      checkDatabase: async () => true,
      version: '0.1.0-test',
    });

    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.headers['x-request-id']).toBeTruthy();
    expect(response.body).toEqual({
      status: 'ok',
      version: '0.1.0-test',
      database: 'up',
    });
  });

  it('responde 503 cuando la base de datos no responde', async () => {
    const app = createApp({
      logger,
      checkDatabase: async () => false,
    });

    const response = await request(app).get('/api/health');
    expect(response.status).toBe(503);
    expect(response.body.status).toBe('degraded');
    expect(response.body.database).toBe('down');
  });

  it('responde 404 con formato de error estándar para rutas desconocidas bajo /api', async () => {
    const app = createApp({
      logger,
      checkDatabase: async () => true,
    });

    const response = await request(app).get('/api/no-existe');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(response.body.error.requestId).toBeTruthy();
  });

  it('responde 400 cuando recibe JSON mal formado', async () => {
    const app = createApp({
      logger,
      checkDatabase: async () => true,
    });

    const response = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"invalido":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FORMAT_ERROR');
  });
});
