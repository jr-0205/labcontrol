import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  api,
  buildQuery,
  setCsrfToken,
  setUnauthorizedHandler,
} from '../src/shared/api/http-client';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('cliente HTTP', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    setCsrfToken(null);
    setUnauthorizedHandler(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setUnauthorizedHandler(null);
  });

  it('hace GET a /api con credenciales de mismo origen', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));

    const result = await api.get<{ ok: boolean }>('/ping');

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/ping',
      expect.objectContaining({ method: 'GET', credentials: 'same-origin' })
    );
    const headers = fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers['X-CSRF-Token']).toBeUndefined();
  });

  it('adjunta el token CSRF en mutaciones', async () => {
    setCsrfToken('csrf-123');
    fetchMock.mockResolvedValue(jsonResponse({ status: 'ok' }));

    await api.post('/auth/logout', { motivo: 'fin' });

    const headers = fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers['X-CSRF-Token']).toBe('csrf-123');
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(JSON.stringify({ motivo: 'fin' }));
  });

  it('normaliza errores de validación con detalle por campo', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(
        jsonResponse(
          {
            error: {
              code: 'VALIDATION_FORMAT_ERROR',
              message: 'Revisa los datos ingresados.',
              requestId: 'req-1',
              details: [{ field: 'email', message: 'El correo no es válido.' }],
            },
          },
          422
        )
      )
    );

    let captured: unknown;
    try {
      await api.get('/auth/me');
    } catch (error) {
      captured = error;
    }

    expect(captured).toBeInstanceOf(ApiError);
    expect(captured).toMatchObject({ status: 422, code: 'VALIDATION_FORMAT_ERROR' });
    expect((captured as ApiError).fieldError('email')).toBe('El correo no es válido.');
  });

  it('invoca el manejador global ante un 401', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(jsonResponse({ error: { code: 'UNAUTHORIZED' } }, 401));

    await expect(api.get('/requests')).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('construye querystrings omitiendo valores vacíos', () => {
    expect(buildQuery({ a: 1, b: undefined, c: '', d: true })).toBe('?a=1&d=true');
  });
});
