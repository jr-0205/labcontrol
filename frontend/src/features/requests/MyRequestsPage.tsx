import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { SkeletonRows } from '../../shared/components/Spinner';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { Tabs } from '../../shared/components/Tabs';
import { useToast } from '../../shared/components/Toast';
import { requestDeadline } from '../../shared/lib/business-hours';
import { formatDateTime } from '../../shared/lib/format';
import { useApi } from '../../shared/lib/use-api';
import { requestsApi, type RequestDto } from './requests.api';
import { RequestDetailModal } from './RequestDetailModal';

const FILTERS = [
  { id: 'activas', label: 'Activas' },
  { id: 'todas', label: 'Todas' },
  { id: 'cerradas', label: 'Historial' },
];

const ACTIVE_STATES = ['PENDIENTE', 'AUTORIZADA', 'EN_PRESTAMO'];
const CLOSED_STATES = ['RECHAZADA', 'CANCELADA', 'VENCIDA', 'DEVUELTA', 'DEVUELTA_CON_DANO'];

export function MyRequestsPage() {
  const toast = useToast();
  const [filter, setFilter] = useState('activas');
  const [detail, setDetail] = useState<RequestDto | null>(null);
  const [toCancel, setToCancel] = useState<RequestDto | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const requests = useApi(() => requestsApi.list({ limit: 100 }), []);
  const all = requests.data?.items ?? [];

  const filtered = useMemo(() => {
    if (filter === 'activas') return all.filter((item) => ACTIVE_STATES.includes(item.estado));
    if (filter === 'cerradas') return all.filter((item) => CLOSED_STATES.includes(item.estado));
    return all;
  }, [all, filter]);

  const counts = useMemo(
    () => ({
      activas: all.filter((item) => ACTIVE_STATES.includes(item.estado)).length,
      todas: all.length,
      cerradas: all.filter((item) => CLOSED_STATES.includes(item.estado)).length,
    }),
    [all]
  );

  const confirmCancel = async () => {
    if (!toCancel) return;
    setCancelling(true);
    setActionError(null);
    try {
      await requestsApi.cancel(toCancel.id);
      toast.success('La solicitud se canceló.');
      setToCancel(null);
      requests.reload();
    } catch (error) {
      setActionError(isApiError(error) ? error.message : 'No se pudo cancelar la solicitud.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="stack">
      <PageHeader
        eyebrow="Alumno"
        title="Mis solicitudes"
        description="Revisa el estado de tus solicitudes y cancela las que aún están pendientes."
        actions={
          <Link className="btn btn--primary btn--md" to="/solicitudes/nueva">
            <Icon name="plus" size={16} />
            Nueva solicitud
          </Link>
        }
      />

      <Tabs
        items={FILTERS.map((item) => ({
          ...item,
          count: counts[item.id as keyof typeof counts],
        }))}
        value={filter}
        onChange={setFilter}
        ariaLabel="Filtro de solicitudes"
      />

      {actionError ? (
        <AlertMessage tone="error" onDismiss={() => setActionError(null)}>
          {actionError}
        </AlertMessage>
      ) : null}

      {requests.error ? (
        <AlertMessage
          tone="error"
          title="No pudimos cargar tus solicitudes"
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
      ) : filtered.length === 0 ? (
        <EmptyState
          title={filter === 'activas' ? 'No tienes solicitudes activas' : 'Sin solicitudes en esta vista'}
          description="Cuando crees una solicitud aparecerá aquí con su estado actualizado."
          action={
            <Link className="btn btn--secondary btn--md" to="/catalogo">
              Explorar catálogo
            </Link>
          }
        />
      ) : (
        <div className="stack-sm">
          {filtered.map((request) => {
            const deadline = requestDeadline(request.fechaSolicitud);
            const showDeadline = request.estado === 'PENDIENTE';
            return (
              <article key={request.id} className="request-card">
                <div className="request-card__main">
                  <div className="request-card__head">
                    <StatusBadge state={request.estado} />
                    <span className="muted">{formatDateTime(request.fechaSolicitud)}</span>
                    {showDeadline ? (
                      <span className={`deadline${deadline.expired ? ' is-expired' : deadline.urgent ? ' is-urgent' : ''}`}>
                        <Icon name="calendar" size={14} />
                        {deadline.expired
                          ? 'Plazo vencido'
                          : `Vence en ${Math.max(1, Math.round(deadline.hoursLeft))} h hábiles`}
                      </span>
                    ) : null}
                  </div>
                  <p className="request-card__motivo">{request.motivo}</p>
                  <div className="request-card__meta">
                    <span>{request.grupo.nombre}</span>
                    <span>·</span>
                    <span>Devolución: {formatDateTime(request.fechaDevolucionPrevista)}</span>
                    <span>·</span>
                    <span>{request.equipos.length} equipo(s)</span>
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
                    <Button variant="danger" size="sm" onClick={() => setToCancel(request)}>
                      Cancelar
                    </Button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <RequestDetailModal request={detail} onClose={() => setDetail(null)} />

      <ConfirmDialog
        open={toCancel !== null}
        title="Cancelar solicitud"
        description="La solicitud dejará de estar pendiente y no podrá reactivarse. ¿Deseas continuar?"
        confirmLabel="Sí, cancelar"
        cancelLabel="Volver"
        tone="danger"
        loading={cancelling}
        onConfirm={() => void confirmCancel()}
        onClose={() => (cancelling ? undefined : setToCancel(null))}
      />
    </div>
  );
}
