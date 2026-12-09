import { useEffect, useMemo, useState } from 'react';
import type { EstadoSolicitud } from '@labcontrol/contracts';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { Field } from '../../shared/components/Field';
import { Modal } from '../../shared/components/Modal';
import { SkeletonRows } from '../../shared/components/Spinner';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { useToast } from '../../shared/components/Toast';
import { formatDateTime } from '../../shared/lib/format';
import { useApi } from '../../shared/lib/use-api';
import { RequestDetailModal } from '../requests/RequestDetailModal';
import { requestsApi, type RequestDto } from '../requests/requests.api';
import { adminApi } from './admin.api';

const STATES: EstadoSolicitud[] = [
  'PENDIENTE',
  'AUTORIZADA',
  'RECHAZADA',
  'CANCELADA',
  'VENCIDA',
  'EN_PRESTAMO',
  'DEVUELTA',
  'DEVUELTA_CON_DANO',
];

export function RequestsAdminTab() {
  const [estado, setEstado] = useState('');
  const [detail, setDetail] = useState<RequestDto | null>(null);
  const [reassign, setReassign] = useState<RequestDto | null>(null);
  const [annul, setAnnul] = useState<RequestDto | null>(null);
  const docentes = useApi(() => adminApi.listUsers({ rol: 'DOCENTE', activo: 'true', limit: 200 }), []);
  const requests = useApi(
    () => requestsApi.list({ estado: (estado || undefined) as EstadoSolicitud | undefined, limit: 200 }),
    [estado]
  );

  const items = requests.data?.items ?? [];
  const sorted = useMemo(
    () => [...items].sort((a, b) => new Date(b.fechaSolicitud).getTime() - new Date(a.fechaSolicitud).getTime()),
    [items]
  );

  return (
    <div className="stack-sm">
      <div className="toolbar">
        <select
          className="select"
          value={estado}
          onChange={(event) => setEstado(event.target.value)}
          aria-label="Filtrar por estado"
        >
          <option value="">Todos los estados</option>
          {STATES.map((state) => (
            <option key={state} value={state}>
              {state.replaceAll('_', ' ')}
            </option>
          ))}
        </select>
        <span className="toolbar__count">{sorted.length} solicitudes</span>
      </div>

      {requests.error ? (
        <AlertMessage tone="error">{requests.error.message}</AlertMessage>
      ) : requests.loading ? (
        <SkeletonRows rows={5} />
      ) : sorted.length === 0 ? (
        <EmptyState title="Sin solicitudes" description="No hay solicitudes para este filtro." />
      ) : (
        <div className="stack-sm">
          {sorted.map((request) => (
            <article key={request.id} className="request-card">
              <div className="request-card__main">
                <div className="request-card__head">
                  <StatusBadge state={request.estado} />
                  <span className="muted">{formatDateTime(request.fechaSolicitud)}</span>
                </div>
                <p className="request-card__motivo">{request.motivo}</p>
                <div className="request-card__meta">
                  <strong>{request.alumno.nombre}</strong>
                  <span>·</span>
                  <span>{request.grupo.nombre}</span>
                  <span>·</span>
                  <span>Docente: {request.docente.nombre}</span>
                  <span>·</span>
                  <span>{request.equipos.length} equipo(s)</span>
                </div>
              </div>
              <div className="request-card__actions">
                <Button variant="ghost" size="sm" onClick={() => setDetail(request)}>
                  Detalle
                </Button>
                {(request.estado === 'PENDIENTE' || request.estado === 'AUTORIZADA') ? (
                  <Button variant="secondary" size="sm" onClick={() => setReassign(request)}>
                    Reasignar
                  </Button>
                ) : null}
                {request.estado === 'AUTORIZADA' ? (
                  <Button variant="danger" size="sm" onClick={() => setAnnul(request)}>
                    Anular
                  </Button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <RequestDetailModal request={detail} onClose={() => setDetail(null)} />

      <ReassignModal
        request={reassign}
        docentes={docentes.data?.items ?? []}
        onClose={() => setReassign(null)}
        onDone={() => {
          setReassign(null);
          requests.reload();
        }}
      />

      <AnnulModal
        request={annul}
        onClose={() => setAnnul(null)}
        onDone={() => {
          setAnnul(null);
          requests.reload();
        }}
      />
    </div>
  );
}

function ReassignModal({
  request,
  docentes,
  onClose,
  onDone,
}: {
  request: RequestDto | null;
  docentes: { id: string; nombre: string }[];
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [docenteId, setDocenteId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (request) {
      setDocenteId(request.docenteId);
      setError(null);
    }
  }, [request]);

  const submit = async () => {
    if (!request) return;
    if (!docenteId) {
      setError('Selecciona un docente.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await requestsApi.reassign(request.id, { docenteId });
      toast.success('Solicitud reasignada.');
      onDone();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo reasignar la solicitud.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={request !== null}
      onClose={saving ? () => undefined : onClose}
      title="Reasignar solicitud"
      description={request ? `${request.alumno.nombre} · ${request.grupo.nombre}` : undefined}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={saving}>
            Reasignar
          </Button>
        </>
      }
    >
      <div className="form">
        {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
        <Field label="Docente responsable" htmlFor="reassign-docente" required>
          <select
            id="reassign-docente"
            className="select"
            value={docenteId}
            onChange={(event) => setDocenteId(event.target.value)}
          >
            <option value="">Selecciona un docente</option>
            {docentes.map((docente) => (
              <option key={docente.id} value={docente.id}>
                {docente.nombre}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </Modal>
  );
}

function AnnulModal({
  request,
  onClose,
  onDone,
}: {
  request: RequestDto | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (request) {
      setMotivo('');
      setError(null);
    }
  }, [request]);

  const submit = async () => {
    if (!request) return;
    if (motivo.trim().length === 0) {
      setError('El motivo es obligatorio para anular.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await requestsApi.annul(request.id, { motivo: motivo.trim() });
      toast.success('Solicitud anulada.');
      onDone();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo anular la solicitud.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={request !== null}
      onClose={saving ? () => undefined : onClose}
      title="Anular solicitud autorizada"
      description={request ? `${request.alumno.nombre} · ${request.grupo.nombre}` : undefined}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={submit} loading={saving}>
            Anular solicitud
          </Button>
        </>
      }
    >
      <div className="form">
        {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
        <AlertMessage tone="warning">
          La solicitud no podrá entregarse. La anulación queda registrada en el historial.
        </AlertMessage>
        <Field label="Motivo" htmlFor="annul-motivo" required>
          <textarea
            id="annul-motivo"
            className="textarea"
            rows={3}
            value={motivo}
            onChange={(event) => {
              setMotivo(event.target.value);
              setError(null);
            }}
            placeholder="Ej. El equipo fue retirado por mantenimiento."
          />
        </Field>
      </div>
    </Modal>
  );
}
