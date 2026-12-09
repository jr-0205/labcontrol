import { useState } from 'react';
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
import { SEVERITY } from '../../shared/lib/labels';
import type { AsyncResult } from '../../shared/lib/use-api';
import { catalogApi, type Incident, type Paginated } from '../catalog/catalog.api';

export function IncidentsTab({ incidents }: { incidents: AsyncResult<Paginated<Incident>> }) {
  const toast = useToast();
  const [selected, setSelected] = useState<Incident | null>(null);
  const [observation, setObservation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const items = incidents.data?.items ?? [];

  const openValidate = (incident: Incident) => {
    setSelected(incident);
    setObservation('');
    setError(null);
  };

  const submit = async () => {
    if (!selected) return;
    if (observation.trim().length === 0) {
      setError('La observación es obligatoria para validar la incidencia.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await catalogApi.validateIncident(selected.id, observation.trim());
      toast.success('Incidencia validada.');
      setSelected(null);
      incidents.reload();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo validar la incidencia.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="stack-sm">
      {incidents.error ? (
        <AlertMessage
          tone="error"
          action={
            <Button variant="secondary" size="sm" onClick={incidents.reload}>
              Reintentar
            </Button>
          }
        >
          {incidents.error.message}
        </AlertMessage>
      ) : null}

      {incidents.loading ? (
        <SkeletonRows rows={3} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No hay incidencias pendientes"
          description="Las incidencias reportadas por los usuarios aparecerán aquí para su validación."
        />
      ) : (
        <div className="stack-sm">
          {items.map((incident) => {
            const severity = SEVERITY[incident.severidad];
            return (
              <article key={incident.id} className="incident-card">
                <div className="incident-card__main">
                  <div className="incident-card__head">
                    <span className="code-chip">{incident.equipo.codigoInventario}</span>
                    <strong>{incident.equipo.nombre}</strong>
                    <StatusBadge
                      state={incident.severidad}
                      label={`Severidad ${severity.label}`}
                      tone={severity.tone}
                    />
                    <span className="muted">{formatDateTime(incident.fechaReporte)}</span>
                  </div>
                  <p>{incident.descripcion}</p>
                  <p className="muted">Reportó: {incident.reportadoPor.nombre}</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => openValidate(incident)}>
                  Validar
                </Button>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={selected !== null}
        onClose={submitting ? () => undefined : () => setSelected(null)}
        title="Validar incidencia"
        description={selected ? `${selected.equipo.nombre} · ${selected.equipo.codigoInventario}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)} disabled={submitting}>
              Cancelar
            </Button>
            <Button onClick={submit} loading={submitting}>
              Validar incidencia
            </Button>
          </>
        }
      >
        <div className="form">
          {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
          {selected ? (
            <div className="decision-summary">
              <span className="muted">Descripción reportada</span>
              <p>{selected.descripcion}</p>
            </div>
          ) : null}
          <Field label="Observación" htmlFor="incident-validation" required>
            <textarea
              id="incident-validation"
              className="textarea"
              rows={3}
              value={observation}
              onChange={(event) => {
                setObservation(event.target.value);
                setError(null);
              }}
              placeholder="Ej. Se verificó el daño y se envía a mantenimiento."
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
