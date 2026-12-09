import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ParameterLimits } from '@labcontrol/contracts';
import { adminApi } from '../src/features/admin/admin.api';
import { catalogApi, type Category, type Equipment } from '../src/features/catalog/catalog.api';
import { NewRequestPage } from '../src/features/requests/NewRequestPage';
import { requestsApi } from '../src/features/requests/requests.api';
import { ApiError } from '../src/shared/api/http-client';
import { ToastProvider } from '../src/shared/components/Toast';
import { toDateTimeLocal } from '../src/shared/lib/format';

vi.mock('../src/features/admin/admin.api', () => ({
  adminApi: { getLimits: vi.fn() },
}));

vi.mock('../src/features/catalog/catalog.api', () => ({
  catalogApi: { listCategories: vi.fn(), listEquipment: vi.fn() },
}));

vi.mock('../src/features/requests/requests.api', () => ({
  requestsApi: { list: vi.fn(), create: vi.fn() },
}));

const LIMITS: ParameterLimits = {
  maxEquiposPorSolicitud: 2,
  maxSolicitudesActivasAlumno: 2,
  horasHabilesCaducidad: 48,
  diasHabilesLunVie: true,
};

const CATEGORIES: Category[] = [
  { id: 'cat-1', nombre: 'Electrónica', descripcion: null, activo: true },
];

const EQUIPMENT: Equipment[] = [
  {
    id: 'eq-1',
    codigoInventario: 'EQ-001',
    nombre: 'Osciloscopio',
    descripcion: null,
    categoriaId: 'cat-1',
    estado: 'DISPONIBLE',
    activo: true,
    motivoBaja: null,
  },
  {
    id: 'eq-2',
    codigoInventario: 'EQ-002',
    nombre: 'Multímetro',
    descripcion: null,
    categoriaId: 'cat-1',
    estado: 'DISPONIBLE',
    activo: true,
    motivoBaja: null,
  },
  {
    id: 'eq-3',
    codigoInventario: 'EQ-003',
    nombre: 'Fuente de poder',
    descripcion: null,
    categoriaId: 'cat-1',
    estado: 'DISPONIBLE',
    activo: true,
    motivoBaja: null,
  },
];

function futureDate(days = 2): string {
  return toDateTimeLocal(new Date(Date.now() + days * 86_400_000));
}

function renderForm() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <NewRequestPage />
      </MemoryRouter>
    </ToastProvider>
  );
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Motivo/), 'Práctica de circuitos digitales.');
  fireEvent.change(screen.getByLabelText(/Fecha y hora de devolución/), {
    target: { value: futureDate() },
  });
}

describe('formulario de nueva solicitud', () => {
  beforeEach(() => {
    vi.mocked(adminApi.getLimits).mockResolvedValue({ limits: LIMITS });
    vi.mocked(catalogApi.listCategories).mockResolvedValue({ items: CATEGORIES });
    vi.mocked(catalogApi.listEquipment).mockResolvedValue({
      items: EQUIPMENT,
      total: EQUIPMENT.length,
    });
    vi.mocked(requestsApi.list).mockResolvedValue({ items: [], total: 0 });
    vi.mocked(requestsApi.create).mockResolvedValue({ solicitud: {} as never });
  });

  it('exige seleccionar al menos un equipo antes de enviar', async () => {
    const user = userEvent.setup();
    renderForm();

    expect(await screen.findByText('Osciloscopio')).toBeInTheDocument();
    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(
      await screen.findByText('Selecciona al menos un equipo del catálogo.')
    ).toBeInTheDocument();
    expect(requestsApi.create).not.toHaveBeenCalled();
  });

  it('rechaza una fecha de devolución en el pasado', async () => {
    const user = userEvent.setup();
    renderForm();

    expect(await screen.findByText('Osciloscopio')).toBeInTheDocument();
    await user.click(screen.getAllByRole('checkbox')[0]!);
    await user.type(screen.getByLabelText(/Motivo/), 'Práctica de circuitos digitales.');
    fireEvent.change(screen.getByLabelText(/Fecha y hora de devolución/), {
      target: { value: toDateTimeLocal(new Date(Date.now() - 86_400_000)) },
    });
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(
      await screen.findByText('La fecha de devolución debe ser futura.')
    ).toBeInTheDocument();
    expect(requestsApi.create).not.toHaveBeenCalled();
  });

  it('respeta el máximo de equipos configurado', async () => {
    const user = userEvent.setup();
    renderForm();

    expect(await screen.findByText('Osciloscopio')).toBeInTheDocument();
    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[0]!);
    await user.click(checkboxes[1]!);

    expect(checkboxes[2]).toBeDisabled();
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
  });

  it('muestra el mensaje de conflicto 409 devuelto por la API', async () => {
    const user = userEvent.setup();
    vi.mocked(requestsApi.create).mockRejectedValueOnce(
      new ApiError(
        409,
        'CONFLICT_ACTIVE_REQUEST_LIMIT',
        'Has alcanzado el máximo de 2 solicitudes activas permitidas.'
      )
    );
    renderForm();

    expect(await screen.findByText('Osciloscopio')).toBeInTheDocument();
    await user.click(screen.getAllByRole('checkbox')[0]!);
    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    await waitFor(() => expect(requestsApi.create).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByText('Has alcanzado el máximo de 2 solicitudes activas permitidas.')
    ).toBeInTheDocument();
  });
});
