import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/app/routes';
import { ToastProvider } from '../src/shared/components/Toast';
import { AuthProvider } from '../src/shared/auth/AuthContext';

const DOCENTE = {
  id: '11111111-1111-4111-8111-111111111111',
  nombre: 'Ana Docente',
  email: 'docente@labcontrol.edu',
  rol: 'DOCENTE',
  activo: true,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderAt(path: string) {
  return render(
    <AuthProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

describe('guardas de autenticación y rol', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('redirige a /login cuando no hay sesión', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { code: 'UNAUTHORIZED', message: 'No autorizado' } }, 401)
    );

    renderAt('/docente/bandeja');

    expect(
      await screen.findByRole('heading', { name: 'Inicia sesión' })
    ).toBeInTheDocument();
  });

  it('muestra 403 cuando el rol no tiene acceso a la ruta', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user: DOCENTE, csrfToken: 'csrf-token' }));

    renderAt('/admin');

    expect(await screen.findByRole('heading', { name: 'Sin permiso' })).toBeInTheDocument();
  });
});
