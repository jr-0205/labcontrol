import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loansApi, type LoanDto } from '../src/features/loans/loans.api';
import { ReturnModal } from '../src/features/loans/ReturnModal';
import { ToastProvider } from '../src/shared/components/Toast';

vi.mock('../src/features/loans/loans.api', () => ({
  loansApi: { returnLoan: vi.fn() },
}));

function makeLoan(overrides: Partial<LoanDto> = {}): LoanDto {
  const now = new Date();
  return {
    id: 'loan-1',
    solicitudId: 'req-1',
    estado: 'ACTIVO',
    atrasado: false,
    fechaEntrega: now.toISOString(),
    fechaDevolucionReal: null,
    observacionDevolucion: null,
    solicitud: {
      id: 'req-1',
      estado: 'EN_PRESTAMO',
      motivo: 'Práctica de circuitos.',
      grupoId: 'group-1',
      fechaDevolucionPrevista: new Date(now.getTime() + 86_400_000).toISOString(),
      alumno: { id: 'user-alumno', nombre: 'Lucía Alumna', email: 'alumna@labcontrol.edu' },
      grupo: { id: 'group-1', nombre: 'Grupo 7B' },
    },
    encargadoEntrega: {
      id: 'user-encargado',
      nombre: 'Elena Encargada',
      email: 'encargado@labcontrol.edu',
    },
    encargadoDevolucion: null,
    equipos: [
      {
        id: 'eq-1',
        codigoInventario: 'EQ-001',
        nombre: 'Osciloscopio',
        estado: 'PRESTADO',
        activo: true,
        estadoDevolucion: null,
        observacion: null,
      },
    ],
    ...overrides,
  };
}

function renderReturn(loan: LoanDto) {
  const onDone = vi.fn();
  render(
    <ToastProvider>
      <ReturnModal loan={loan} onClose={vi.fn()} onDone={onDone} />
    </ToastProvider>
  );
  return { onDone };
}

describe('devolución de préstamos', () => {
  beforeEach(() => {
    vi.mocked(loansApi.returnLoan).mockResolvedValue({ prestamo: {} as never });
  });

  it('exige observación por equipo dañado y confirma antes de registrar', async () => {
    const user = userEvent.setup();
    const { onDone } = renderReturn(makeLoan());

    await user.click(screen.getByRole('button', { name: 'Dañado' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar devolución' }));

    expect(
      await screen.findByText('Cada equipo dañado requiere una observación.')
    ).toBeInTheDocument();
    expect(loansApi.returnLoan).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/Observación del daño/), 'Pantalla rota.');
    await user.click(screen.getByRole('button', { name: 'Confirmar devolución' }));

    const confirm = await screen.findByRole('dialog', { name: 'Confirmar devolución con daño' });
    expect(loansApi.returnLoan).not.toHaveBeenCalled();

    await user.click(within(confirm).getByRole('button', { name: 'Sí, registrar daño' }));

    await waitFor(() =>
      expect(loansApi.returnLoan).toHaveBeenCalledWith('loan-1', {
        items: [{ equipoId: 'eq-1', estadoDevolucion: 'DANADO', observacion: 'Pantalla rota.' }],
      })
    );
    expect(onDone).toHaveBeenCalled();
  });

  it('exige observación general cuando el préstamo está atrasado', async () => {
    const user = userEvent.setup();
    renderReturn(makeLoan({ atrasado: true }));

    await user.click(screen.getByRole('button', { name: 'Confirmar devolución' }));
    expect(
      await screen.findByText('El préstamo está atrasado: registra una observación general.')
    ).toBeInTheDocument();
    expect(loansApi.returnLoan).not.toHaveBeenCalled();

    await user.type(
      screen.getByLabelText(/Observación general/),
      'Se devolvió un día después.'
    );
    await user.click(screen.getByRole('button', { name: 'Confirmar devolución' }));

    await waitFor(() =>
      expect(loansApi.returnLoan).toHaveBeenCalledWith('loan-1', {
        items: [{ equipoId: 'eq-1', estadoDevolucion: 'CONFORME' }],
        observacion: 'Se devolvió un día después.',
      })
    );
  });
});
