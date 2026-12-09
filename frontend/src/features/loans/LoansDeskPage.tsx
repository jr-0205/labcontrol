import { useMemo, useState } from 'react';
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
import { formatDateTime } from '../../shared/lib/format';
import { useApi } from '../../shared/lib/use-api';
import { catalogApi, type Equipment } from '../catalog/catalog.api';
import { requestsApi, type RequestDto } from '../requests/requests.api';
import { IncidentsTab } from './IncidentsTab';
import { loansApi } from './loans.api';
import { ReturnModal } from './ReturnModal';
import { ReviewModal } from './ReviewModal';
import type { LoanDto } from './loans.api';

export function LoansDeskPage() {
  const toast = useToast();
  const [tab, setTab] = useState('entregas');
  const [toDeliver, setToDeliver] = useState<RequestDto | null>(null);
  const [delivering, setDelivering] = useState(false);
  const [deliverError, setDeliverError] = useState<string | null>(null);
  const [toReturn, setToReturn] = useState<LoanDto | null>(null);
  const [toReview, setToReview] = useState<Equipment | null>(null);

  const authorized = useApi(() => requestsApi.list({ estado: 'AUTORIZADA', limit: 100 }), []);
  const loans = useApi(() => loansApi.list(), []);
  const reviewEquipment = useApi(
    () => catalogApi.listEquipment({ estado: 'EN_REVISION', limit: 100 }),
    []
  );
  const incidents = useApi(() => catalogApi.listIncidents({ validada: 'false' }), []);

  const activeLoans = useMemo(
    () => (loans.data?.items ?? []).filter((loan) => loan.estado === 'ACTIVO'),
    [loans.data]
  );

  const deliver = async () => {
    if (!toDeliver) return;
    setDelivering(true);
    setDeliverError(null);
    try {
      await loansApi.deliver({ solicitudId: toDeliver.id });
      toast.success('Entrega registrada. Los equipos quedaron en préstamo.');
      setToDeliver(null);
      authorized.reload();
      loans.reload();
    } catch (error) {
      setDeliverError(
        isApiError(error) ? error.message : 'No se pudo registrar la entrega. Recarga el estado.'
      );
      authorized.reload();
      loans.reload();
    } finally {
      setDelivering(false);
    }
  };

  return (
    <div className="stack">
      <PageHeader
        eyebrow="Encargado"
        title="Panel de préstamos"
        description="Entrega equipos autorizados, registra devoluciones y resuelve revisiones e incidencias."
      />

      <Tabs
        items={[
          { id: 'entregas', label: 'Por entregar', count: authorized.data?.items.length ?? 0 },
          { id: 'activos', label: 'Préstamos activos', count: activeLoans.length },
          { id: 'revision', label: 'En revisión', count: reviewEquipment.data?.items.length ?? 0 },
          { id: 'incidencias', label: 'Incidencias', count: incidents.data?.items.length ?? 0 },
        ]}
        value={tab}
        onChange={setTab}
        ariaLabel="Secciones del panel de préstamos"
      />

      {deliverError ? (
        <AlertMessage tone="error" title="No se registró la entrega" onDismiss={() => setDeliverError(null)}>
          {deliverError} El estado se recargó para mostrar la disponibilidad real.
        </AlertMessage>
      ) : null}

      {tab === 'entregas' ? (
        <section className="stack-sm">
          {authorized.loading ? (
            <SkeletonRows rows={3} />
          ) : authorized.error ? (
            <AlertMessage tone="error">{authorized.error.message}</AlertMessage>
          ) : (authorized.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="No hay solicitudes autorizadas por entregar"
              description="Cuando un docente autorice una solicitud aparecerá aquí."
            />
          ) : (
            authorized.data?.items.map((request) => (
              <article key={request.id} className="request-card">
                <div className="request-card__main">
                  <div className="request-card__head">
                    <StatusBadge state={request.estado} />
                    <span className="muted">Solicitada {formatDateTime(request.fechaSolicitud)}</span>
                  </div>
                  <div className="request-card__meta">
                    <strong>{request.alumno.nombre}</strong>
                    <span>·</span>
                    <span>{request.grupo.nombre}</span>
                    <span>·</span>
                    <span>Devolución prevista: {formatDateTime(request.fechaDevolucionPrevista)}</span>
                  </div>
                  <div className="chip-row">
                    {request.equipos.map((equipment) => (
                      <span key={equipment.id} className="chip">
                        {equipment.codigoInventario} · {equipment.nombre}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="request-card__actions">
                  <Button variant="primary" size="sm" onClick={() => setToDeliver(request)}>
                    Registrar entrega
                  </Button>
                </div>
              </article>
            ))
          )}
        </section>
      ) : null}

      {tab === 'activos' ? (
        <section className="stack-sm">
          {loans.loading ? (
            <SkeletonRows rows={3} />
          ) : loans.error ? (
            <AlertMessage tone="error">{loans.error.message}</AlertMessage>
          ) : activeLoans.length === 0 ? (
            <EmptyState title="No hay préstamos activos" description="Las entregas vigentes aparecerán aquí." />
          ) : (
            activeLoans.map((loan) => (
              <article key={loan.id} className={`loan-card${loan.atrasado ? ' is-late' : ''}`}>
                <div className="loan-card__main">
                  <div className="loan-card__head">
                    <StatusBadge state={loan.estado} />
                    {loan.atrasado ? (
                      <span className="badge badge--danger">
                        <span className="badge__dot" aria-hidden="true" />
                        Atrasado
                      </span>
                    ) : null}
                    <span className="muted">Entregado {formatDateTime(loan.fechaEntrega)}</span>
                  </div>
                  <div className="request-card__meta">
                    <strong>{loan.solicitud.alumno.nombre}</strong>
                    <span>·</span>
                    <span>{loan.solicitud.grupo.nombre}</span>
                    <span>·</span>
                    <span>Devolución prevista: {formatDateTime(loan.solicitud.fechaDevolucionPrevista)}</span>
                  </div>
                  <div className="chip-row">
                    {loan.equipos.map((equipment) => (
                      <span key={equipment.id} className="chip">
                        {equipment.codigoInventario} · {equipment.nombre}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="request-card__actions">
                  <Button variant="secondary" size="sm" onClick={() => setToReturn(loan)}>
                    Registrar devolución
                  </Button>
                </div>
              </article>
            ))
          )}
        </section>
      ) : null}

      {tab === 'revision' ? (
        <section className="stack-sm">
          {reviewEquipment.loading ? (
            <SkeletonRows rows={3} />
          ) : reviewEquipment.error ? (
            <AlertMessage tone="error">{reviewEquipment.error.message}</AlertMessage>
          ) : (reviewEquipment.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="No hay equipos en revisión"
              description="Los equipos devueltos con daño aparecerán aquí."
            />
          ) : (
            <div className="card-grid">
              {reviewEquipment.data?.items.map((equipment) => (
                <article key={equipment.id} className="equipment-card">
                  <div className="equipment-card__top">
                    <span className="code-chip">{equipment.codigoInventario}</span>
                    <StatusBadge state={equipment.estado} />
                  </div>
                  <h3 className="equipment-card__title">{equipment.nombre}</h3>
                  <p className="equipment-card__description">
                    {equipment.descripcion || 'Equipo pendiente de revisión tras una devolución con daño.'}
                  </p>
                  <div className="equipment-card__actions">
                    <Button variant="secondary" size="sm" onClick={() => setToReview(equipment)}>
                      Resolver revisión
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {tab === 'incidencias' ? <IncidentsTab incidents={incidents} /> : null}

      <ConfirmDialog
        open={toDeliver !== null}
        title="Registrar entrega"
        description={
          toDeliver
            ? `Se entregarán ${toDeliver.equipos.length} equipo(s) a ${toDeliver.alumno.nombre}. Verifica que estén presentes antes de confirmar.`
            : undefined
        }
        confirmLabel="Confirmar entrega"
        tone="success"
        loading={delivering}
        onConfirm={() => void deliver()}
        onClose={() => (delivering ? undefined : setToDeliver(null))}
      />

      <ReturnModal
        loan={toReturn}
        onClose={() => setToReturn(null)}
        onDone={() => {
          setToReturn(null);
          loans.reload();
          authorized.reload();
          reviewEquipment.reload();
        }}
      />

      <ReviewModal
        equipment={toReview}
        onClose={() => setToReview(null)}
        onDone={() => {
          setToReview(null);
          reviewEquipment.reload();
        }}
      />
    </div>
  );
}

export type { LoanDto };
