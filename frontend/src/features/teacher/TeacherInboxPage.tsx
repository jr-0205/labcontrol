import { useMemo, useState } from 'react';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { SkeletonRows } from '../../shared/components/Spinner';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { Tabs } from '../../shared/components/Tabs';
import { requestDeadline } from '../../shared/lib/business-hours';
import { formatDateTime } from '../../shared/lib/format';
import { useApi } from '../../shared/lib/use-api';
import { requestsApi, type RequestDto } from '../requests/requests.api';
import { RequestDetailModal } from '../requests/RequestDetailModal';
import { DecisionDialog } from './DecisionDialog';

type Mode = 'authorize' | 'reject' | 'annul';

const TABS = [
  { id: 'pendientes', label: 'Pendientes' },
  { id: 'autorizadas', label: 'Autorizadas' },
  { id: 'todas', label: 'Todas' },
];

export function TeacherInboxPage() {
  const [tab, setTab] = useState('pendientes');
  const [detail, setDetail] = useState<RequestDto | null>(null);
  const [decision, setDecision] = useState<{ mode: Mode; request: RequestDto } | null>(null);
  const requests = useApi(() => requestsApi.list({ limit: 200 }), []);

  const all = requests.data?.items ?? [];

  const counts = useMemo(
    () => ({
      pendientes: all.filter((item) => item.estado === 'PENDIENTE').length,
      autorizadas: all.filter((item) => item.estado === 'AUTORIZADA').length,
      todas: all.length,
    }),
    [all]
  );

  const visible = useMemo(() => {
    let list = all;
    if (tab === 'pendientes') list = all.filter((item) => item.estado === 'PENDIENTE');
    if (tab === 'autorizadas') list = all.filter((item) => item.estado === 'AUTORIZADA');
    return [...list].sort((a, b) => {
      if (a.estado === 'PENDIENTE' && b.estado === 'PENDIENTE') {
        return new Date(a.fechaSolicitud).getTime() - new Date(b.fechaSolicitud).getTime();
      }
      return new Date(b.fechaSolicitud).getTime() - new Date(a.fechaSolicitud).getTime();
    });
  }, [all, tab]);

  return (
    <div className="stack">
      <PageHeader
        eyebrow="Docente"
        title="Bandeja de solicitudes"
        description="Revisa, autoriza o rechaza las solicitudes de tus grupos. Las más antiguas aparecen primero."
      />

      <Tabs
        items={TABS.map((item) => ({ ...item, count: counts[item.id as keyof typeof counts] }))}
        value={tab}
        onChange={setTab}
        ariaLabel="Estado de solicitudes"
      />

      {requests.error ? (
        <AlertMessage
          tone="error"
          title="No pudimos cargar la bandeja"
          action={
            <Button variant="secondary" size="sm" onClick={requests.reload}>
              Reintentar
            </Button>
          }
        >
          {requests.error.message}
        </AlertMessage>
      ) : null}

      {requests.loading ? (
        <SkeletonRows rows={4} />
      ) : visible.length === 0 ? (
        <EmptyState
          title={tab === 'pendientes' ? 'No hay solicitudes pendientes' : 'Sin solicitudes en esta vista'}
          description="Cuando tus alumnos envíen solicitudes aparecerán aquí."
        />
      ) : (
        <div className="stack-sm">
          {visible.map((request) => {
            const deadline = requestDeadline(request.fechaSolicitud);
            const isPending = request.estado === 'PENDIENTE';
            return (
              <article key={request.id} className="request-card">
                <div className="request-card__main">
                  <div className="request-card__head">
                    <StatusBadge state={request.estado} />
                    <span className="muted">{formatDateTime(request.fechaSolicitud)}</span>
                    {isPending ? (
                      <span
                        className={`deadline${deadline.expired ? ' is-expired' : deadline.urgent ? ' is-urgent' : ''}`}
                      >
                        <Icon name="calendar" size={14} />
                        {deadline.expired
                          ? 'Plazo vencido'
                          : `Vence en ${Math.max(1, Math.round(deadline.hoursLeft))} h hábiles`}
                      </span>
                    ) : null}
                  </div>
                  <p className="request-card__motivo">{request.motivo}</p>
                  <div className="request-card__meta">
                    <strong>{request.alumno.nombre}</strong>
                    <span>·</span>
                    <span>{request.grupo.nombre}</span>
                    <span>·</span>
                    <span>Devolución: {formatDateTime(request.fechaDevolucionPrevista)}</span>
                  </div>
                  <div className="chip-row">
                    {request.equipos.map((equipment) => (
                      <span key={equipment.id} className="chip">
                        {equipment.nombre}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="request-card__actions">
                  <Button variant="ghost" size="sm" onClick={() => setDetail(request)}>
                    Ver detalle
                  </Button>
                  {request.estado === 'PENDIENTE' ? (
                    <>
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => setDecision({ mode: 'authorize', request })}
                      >
                        Autorizar
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDecision({ mode: 'reject', request })}
                      >
                        Rechazar
                      </Button>
                    </>
                  ) : null}
                  {request.estado === 'AUTORIZADA' ? (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDecision({ mode: 'annul', request })}
                    >
                      Anular
                    </Button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <RequestDetailModal request={detail} onClose={() => setDetail(null)} />

      <DecisionDialog
        open={decision !== null}
        mode={decision?.mode ?? 'authorize'}
        request={decision?.request ?? null}
        onClose={() => setDecision(null)}
        onDone={() => requests.reload()}
      />
    </div>
  );
}
