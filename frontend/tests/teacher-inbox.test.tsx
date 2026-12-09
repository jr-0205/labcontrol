import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestsApi, type RequestDto } from '../src/features/requests/requests.api';
import { TeacherInboxPage } from '../src/features/teacher/TeacherInboxPage';
import { ToastProvider } from '../src/shared/components/Toast';

vi.mock('../src/features/requests/requests.api', () => ({
  requestsApi: {
    list: vi.fn(),
    authorize: vi.fn(),
    reject: vi.fn(),
    annul: vi.fn(),
  },
}));

function makeRequest(overrides: Partial<RequestDto>): RequestDto {
  const now = new Date();
  return {
    id: 'req-1',
    alumnoId: 'user-alumno',
    docenteId: 'user-docente',
    grupoId: 'group-1',
    estado: 'PENDIENTE',
    motivo: 'Práctica de circuitos digitales.',
    fechaSolicitud: now.toISOString(),
    fechaDevolucionPrevista: new Date(now.getTime() + 3 * 86_400_000).toISOString(),
    observacionDecision: null,
    decididoEn: null,
    alumno: { id: 'user-alumno', nombre: 'Lucía Alumna', email: 'alumna@labcontrol.edu' },
    docente: { id: 'user-docente', nombre: 'Ana Docente', email: 'docente@labcontrol.edu' },
    grupo: { id: 'group-1', nombre: 'Grupo 7B', docenteId: 'user-docente' },
    equipos: [
      {
        id: 'eq-1',
        codigoInventario: 'EQ-001',
        nombre: 'Osciloscopio',
        estado: 'DISPONIBLE',
        activo: true,
      },
    ],
    ...overrides,
  };
}

function renderInbox() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <TeacherInboxPage />
      </MemoryRouter>
    </ToastProvider>
  );
}

describe('bandeja del docente', () => {
  beforeEach(() => {
    vi.mocked(requestsApi.authorize).mockResolvedValue({ solicitud: {} as never });
    vi.mocked(requestsApi.reject).mockResolvedValue({ solicitud: {} as never });
    vi.mocked(requestsApi.annul).mockResolvedValue({ solicitud: {} as never });
  });

  it('exige observación antes de rechazar', async () => {
    const user = userEvent.setup();
    vi.mocked(requestsApi.list).mockResolvedValue({
      items: [makeRequest({})],
      total: 1,
    });

    renderInbox();
    expect(await screen.findByText('Práctica de circuitos digitales.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Rechazar' }));
    const currentDialog = () => screen.getByRole('dialog', { name: 'Rechazar solicitud' });

    await user.click(within(currentDialog()).getByRole('button', { name: 'Rechazar' }));
    expect(
      await within(currentDialog()).findByText('La observación es obligatoria.')
    ).toBeInTheDocument();
    expect(requestsApi.reject).not.toHaveBeenCalled();

    const typeTarget = within(currentDialog()).getByLabelText(/Observación/);
    await user.type(typeTarget, 'Laboratorio cerrado.');
    await user.click(within(currentDialog()).getByRole('button', { name: 'Rechazar' }));

    await waitFor(() =>
      expect(requestsApi.reject).toHaveBeenCalledWith('req-1', {
        observacion: 'Laboratorio cerrado.',
      })
    );
  });

  it('solo ofrece acciones válidas según el estado', async () => {
    const user = userEvent.setup();
    vi.mocked(requestsApi.list).mockResolvedValue({
      items: [
        makeRequest({ id: 'req-pendiente', motivo: 'Solicitud pendiente' }),
        makeRequest({ id: 'req-autorizada', motivo: 'Solicitud autorizada', estado: 'AUTORIZADA' }),
        makeRequest({ id: 'req-vencida', motivo: 'Solicitud vencida', estado: 'VENCIDA' }),
      ],
      total: 3,
    });

    renderInbox();
    expect(await screen.findByText('Solicitud pendiente')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Todas/ }));
    expect(await screen.findByText('Solicitud autorizada')).toBeInTheDocument();
    expect(await screen.findByText('Solicitud vencida')).toBeInTheDocument();

    expect(screen.getAllByRole('button', { name: 'Autorizar' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Rechazar' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Anular' })).toHaveLength(1);

    const expiredCard = screen.getByText('Solicitud vencida').closest('article');
    expect(expiredCard).not.toBeNull();
    expect(
      within(expiredCard as HTMLElement).queryByRole('button', { name: /Autorizar|Rechazar|Anular/ })
    ).toBeNull();
  });

  it('exige motivo antes de anular una solicitud autorizada', async () => {
    const user = userEvent.setup();
    vi.mocked(requestsApi.list).mockResolvedValue({
      items: [makeRequest({ estado: 'AUTORIZADA', motivo: 'Solicitud autorizada' })],
      total: 1,
    });

    renderInbox();
    await screen.findByRole('tab', { name: /Autorizadas/ });
    await user.click(screen.getByRole('tab', { name: /Autorizadas/ }));
    expect(await screen.findByText('Solicitud autorizada')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Anular' }));
    const currentDialog = () => screen.getByRole('dialog', { name: 'Anular solicitud autorizada' });

    await user.click(within(currentDialog()).getByRole('button', { name: 'Anular' }));
    expect(await within(currentDialog()).findByText('El motivo es obligatorio.')).toBeInTheDocument();
    expect(requestsApi.annul).not.toHaveBeenCalled();

    await user.type(within(currentDialog()).getByLabelText(/Motivo/), 'Equipo averiado.');
    await user.click(within(currentDialog()).getByRole('button', { name: 'Anular' }));

    await waitFor(() =>
      expect(requestsApi.annul).toHaveBeenCalledWith('req-1', { motivo: 'Equipo averiado.' })
    );
  });
});
