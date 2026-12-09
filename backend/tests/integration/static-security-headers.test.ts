import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/create-app.js';
import { createLogger } from '../../src/shared/logging/logger.js';

const logger = createLogger('silent', 'test');
const staticDir = mkdtempSync(path.join(tmpdir(), 'labcontrol-spa-'));

mkdirSync(path.join(staticDir, 'assets'), { recursive: true });
writeFileSync(
  path.join(staticDir, 'index.html'),
  '<!doctype html><html><body><div id="root"></div><script src="/assets/app.js"></script></body></html>'
);
writeFileSync(path.join(staticDir, 'assets', 'app.js'), 'console.log("labcontrol");');

function buildApp(overrides: Partial<Parameters<typeof createApp>[0]> = {}) {
  return createApp({
    logger,
    checkDatabase: async () => true,
    staticDir,
    isProduction: true,
    ...overrides,
  });
}

afterAll(() => {
  rmSync(staticDir, { recursive: true, force: true });
});

describe('endurecimiento HTTP y estáticos', () => {
  it('aplica cabeceras de seguridad y CSP compatible con la SPA', async () => {
    const app = buildApp();

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBeTruthy();
    expect(response.headers['content-security-policy']).toContain("default-src 'self'");
    expect(response.headers['content-security-policy']).toContain("style-src 'self' 'unsafe-inline'");
    expect(response.headers['strict-transport-security']).toBeTruthy();
  });

  it('sirve index.html en rutas de la SPA y no en archivos inexistentes', async () => {
    const app = buildApp();

    const root = await request(app).get('/');
    expect(root.status).toBe(200);
    expect(root.text).toContain('<div id="root"></div>');

    const route = await request(app).get('/catalogo');
    expect(route.status).toBe(200);
    expect(route.text).toContain('<div id="root"></div>');

    const asset = await request(app).get('/assets/app.js');
    expect(asset.status).toBe(200);
    expect(asset.text).toContain('labcontrol');

    const missing = await request(app).get('/assets/no-existe.js');
    expect(missing.status).toBe(404);
  });

  it('mantiene el formato JSON de error bajo /api aunque existan estáticos', async () => {
    const app = buildApp();

    const response = await request(app).get('/api/ruta-inexistente');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('habilita CORS solo para el origen explícito configurado', async () => {
    const allowedOrigin = 'https://app.example.com';
    const app = buildApp({ allowedOrigin });

    const allowed = await request(app).get('/api/health').set('Origin', allowedOrigin);
    expect(allowed.headers['access-control-allow-origin']).toBe(allowedOrigin);
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');

    const other = await request(app).get('/api/health').set('Origin', 'https://evil.example.com');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();

    const preflight = await request(app)
      .options('/api/requests')
      .set('Origin', allowedOrigin)
      .set('Access-Control-Request-Method', 'POST');
    expect(preflight.status).toBe(204);
  });

  it('no emite cabeceras CORS cuando no hay origen configurado (mismo origen)', async () => {
    const app = buildApp({ allowedOrigin: null });

    const response = await request(app).get('/api/health').set('Origin', 'https://app.example.com');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('no aplica HSTS fuera de producción', async () => {
    const app = buildApp({ isProduction: false, staticDir: null });

    const response = await request(app).get('/api/health');

    expect(response.headers['strict-transport-security']).toBeUndefined();
  });
});
