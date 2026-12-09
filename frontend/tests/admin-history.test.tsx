import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminApi, type ParameterDto } from '../src/features/admin/admin.api';
import { ParametersTab } from '../src/features/admin/ParametersTab';
import { historyApi, type MovementDto } from '../src/features/history/history.api';
import { HistoryPage } from '../src/features/history/HistoryPage';
import { ToastProvider } from '../src/shared/components/Toast';

vi.mock('../src/features/admin/admin.api', () => ({
  adminApi: {
    listParameters: vi.fn(),
    getLimits: vi.fn(),
    updateParameter: vi.fn(),
  },
}));

vi.mock('../src/features/history/history.api', () => ({
  historyApi: {
    list: vi.fn(),
    correct: vi.fn(),
  },
}));

vi.mock('../src/shared/auth/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'user-admin', nombre: 'Ada Admin', email: 'admin@labcontrol.edu', rol: 'ADMIN' },
  }),
}));

const PARAMETER: ParameterDto = {
  clave: 'MAX_EQUIPOS_POR_SOLICITUD',
  valor: '3',
  tipo: 'INT',
  descripcion: 'Máximo de equipos por solicitud.',
  actualizadoEn: new Date().toISOString(),
};

const MOVEMENT: MovementDto = {
  id: 'mov-12345678',
  entidad: 'SOLICITUD',
  entidadId: 'req-1234567890',
  estadoAnterior: 'PENDIENTE',
  estadoNuevo: 'AUTORIZADA',
  usuarioId: 'user-docente',
  esSistema: false,
  observacion: 'Aprobada por el docente.',
  correctsMovementId: null,
  fecha: new Date().toISOString(),
};

function renderParameters() {
  return render(
    <ToastProvider>
      <ParametersTab />
    </ToastProvider>
  );
}

function renderHistory() {
  return render(
    <ToastProvider>
      <HistoryPage />
    </ToastProvider>
  );
}

describe('parámetros configurables', () => {
  beforeEach(() => {
    vi.mocked(adminApi.listParameters).mockResolvedValue({ items: [PARAMETER] });
    vi.mocked(adminApi.getLimits).mockResolvedValue({
      limits: {
        maxEquiposPorSolicitud: 3,
        maxSolicitudesActivasAlumno: 2,
        horasHabilesCaducidad: 48,
        diasHabilesLunVie: true,
      },
    });
    vi.mocked(adminApi.updateParameter).mockResolvedValue({ parametro: PARAMETER });
  });

  it('actualiza un parámetro y confirma con un aviso', async () => {
    const user = userEvent.setup();
    renderParameters();

    const input = await screen.findByLabelText('Valor de MAX_EQUIPOS_POR_SOLICITUD');
    expect(input).toHaveValue(3);

    await user.clear(input);
    await user.type(input, '5');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(adminApi.updateParameter).toHaveBeenCalledWith('MAX_EQUIPOS_POR_SOLICITUD', {
      valor: '5',
    });
    expect(await screen.findByText('Parámetro actualizado.')).toBeInTheDocument();
  });

  it('no permite guardar un valor vacío', async () => {
    const user = userEvent.setup();
    renderParameters();

    const input = await screen.findByLabelText('Valor de MAX_EQUIPOS_POR_SOLICITUD');
    await user.clear(input);
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('El valor es obligatorio.')).toBeInTheDocument();
    expect(adminApi.updateParameter).not.toHaveBeenCalled();
  });
});

describe('historial inmutable', () => {
  beforeEach(() => {
    vi.mocked(historyApi.list).mockResolvedValue({ items: [MOVEMENT], total: 1 });
    vi.mocked(historyApi.correct).mockResolvedValue({ movimiento: MOVEMENT });
  });

  it('no ofrece editar ni eliminar movimientos, solo aclaraciones', async () => {
    renderHistory();

    expect(await screen.findByText('Aprobada por el docente.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /editar|eliminar|borrar/i })).toBeNull();
    expect(screen.getByRole('button', { name: 'Aclarar' })).toBeInTheDocument();
  });

  it('registra una aclaración exigiendo observación', async () => {
    const user = userEvent.setup();
    renderHistory();

    expect(await screen.findByText('Aprobada por el docente.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Aclarar' }));

    const currentDialog = () => screen.getByRole('dialog', { name: 'Registrar aclaración' });
    await user.click(within(currentDialog()).getByRole('button', { name: 'Registrar aclaración' }));
    expect(
      await within(currentDialog()).findByText('La observación es obligatoria.')
    ).toBeInTheDocument();
    expect(historyApi.correct).not.toHaveBeenCalled();

    await user.type(
      within(currentDialog()).getByLabelText(/Observación/),
      'Se corrige el estado registrado por error.'
    );
    await user.click(within(currentDialog()).getByRole('button', { name: 'Registrar aclaración' }));

    await waitFor(() =>
      expect(historyApi.correct).toHaveBeenCalledWith('mov-12345678', {
        observacion: 'Se corrige el estado registrado por error.',
      })
    );
  });
});
