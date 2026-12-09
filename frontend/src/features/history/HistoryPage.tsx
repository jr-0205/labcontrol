import { useEffect, useState } from 'react';
import type { EntidadMovimiento } from '@labcontrol/contracts';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { Field } from '../../shared/components/Field';
import { Modal } from '../../shared/components/Modal';
import { PageHeader } from '../../shared/components/PageHeader';
import { SkeletonRows } from '../../shared/components/Spinner';
import { Tabs } from '../../shared/components/Tabs';
import { useToast } from '../../shared/components/Toast';
import { useAuth } from '../../shared/auth/AuthContext';
import { formatDateTime } from '../../shared/lib/format';
import { ENTITY_LABEL } from '../../shared/lib/labels';
import { useApi } from '../../shared/lib/use-api';
import { ReportsTab } from './ReportsTab';
import { historyApi, type MovementDto } from './history.api';

const ENTITIES: EntidadMovimiento[] = ['SOLICITUD', 'EQUIPO', 'PRESTAMO', 'PARAMETRO'];

export function HistoryPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canReport = user?.rol === 'ENCARGADO' || user?.rol === 'ADMIN';
  const isAdmin = user?.rol === 'ADMIN';

  const [tab, setTab] = useState('movimientos');
  const [entidad, setEntidad] = useState('');
  const [entidadId, setEntidadId] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [correcting, setCorrecting] = useState<MovementDto | null>(null);

  const movements = useApi(
    () =>
      historyApi.list({
        entidad: (entidad || undefined) as EntidadMovimiento | undefined,
        entidadId: entidadId || undefined,
        desde: desde ? new Date(desde) : undefined,
        hasta: hasta ? new Date(`${hasta}T23:59:59`) : undefined,
        limit: 200,
      }),
    [entidad, entidadId, desde, hasta]
  );

  const items = movements.data?.items ?? [];

  const tabs = canReport
    ? [
        { id: 'movimientos', label: 'Movimientos' },
        { id: 'reporte', label: 'Reporte consolidado' },
      ]
    : [{ id: 'movimientos', label: 'Movimientos' }];

  return (
    <div className="stack">
      <PageHeader
        eyebrow={isAdmin ? 'Auditoría' : 'Trazabilidad'}
        title="Historial y reportes"
        description={
          isAdmin
            ? 'Consulta el historial inmutable y registra aclaraciones sin editar ni borrar movimientos.'
            : 'Consulta los movimientos visibles según tu rol.'
        }
      />

      <Tabs items={tabs} value={tab} onChange={setTab} ariaLabel="Secciones del historial" />

      {tab === 'reporte' && canReport ? <ReportsTab /> : null}

      {tab === 'movimientos' ? (
        <div className="stack-sm">
          <div className="toolbar toolbar--wrap">
            <select
              className="select"
              value={entidad}
              onChange={(event) => setEntidad(event.target.value)}
              aria-label="Filtrar por entidad"
            >
              <option value="">Todas las entidades</option>
              {ENTITIES.map((entity) => (
                <option key={entity} value={entity}>
                  {ENTITY_LABEL[entity]}
                </option>
              ))}
            </select>
            <input
              className="input input--compact"
              placeholder="ID de entidad"
              value={entidadId}
              onChange={(event) => setEntidadId(event.target.value)}
              aria-label="Filtrar por identificador"
            />
            <label className="inline-field">
              <span>Desde</span>
              <input
                type="date"
                className="input input--compact"
                value={desde}
                onChange={(event) => setDesde(event.target.value)}
              />
            </label>
            <label className="inline-field">
              <span>Hasta</span>
              <input
                type="date"
                className="input input--compact"
                value={hasta}
                onChange={(event) => setHasta(event.target.value)}
              />
            </label>
            <span className="toolbar__count">{movements.data?.total ?? 0} movimientos</span>
          </div>

          {movements.error ? (
            <AlertMessage tone="error">{movements.error.message}</AlertMessage>
          ) : movements.loading ? (
            <SkeletonRows rows={6} />
          ) : items.length === 0 ? (
            <EmptyState
              title="Sin movimientos"
              description="No hay registros de auditoría para los filtros seleccionados."
            />
          ) : (
            <div className="table-wrap">
              <table className="table table--dense">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Entidad</th>
                    <th>Identificador</th>
                    <th>Cambio</th>
                    <th>Observación</th>
                    <th>Origen</th>
                    {isAdmin ? <th className="table__actions">Acciones</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {items.map((movement) => (
                    <tr key={movement.id}>
                      <td className="nowrap">{formatDateTime(movement.fecha)}</td>
                      <td>{ENTITY_LABEL[movement.entidad]}</td>
                      <td>
                        <code className="mono">{movement.entidadId.slice(0, 8)}…</code>
                      </td>
                      <td>
                        <span className="movement-change">
                          {movement.estadoAnterior ?? '∅'}
                          <span aria-hidden="true">→</span>
                          {movement.estadoNuevo ?? '∅'}
                        </span>
                      </td>
                      <td className="muted">{movement.observacion || '—'}</td>
                      <td>
                        {movement.correctsMovementId ? (
                          <span className="badge badge--warning">Aclaración</span>
                        ) : movement.esSistema ? (
                          <span className="badge badge--neutral">Sistema</span>
                        ) : (
                          <span className="badge badge--info">Usuario</span>
                        )}
                      </td>
                      {isAdmin ? (
                        <td className="table__actions">
                          <Button variant="ghost" size="sm" onClick={() => setCorrecting(movement)}>
                            Aclarar
                          </Button>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      <CorrectionModal
        movement={correcting}
        onClose={() => setCorrecting(null)}
        onDone={() => {
          setCorrecting(null);
          movements.reload();
          toast.success('Aclaración registrada en el historial.');
        }}
      />
    </div>
  );
}

function CorrectionModal({
  movement,
  onClose,
  onDone,
}: {
  movement: MovementDto | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [observacion, setObservacion] = useState('');
  const [estadoNuevo, setEstadoNuevo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (movement) {
      setObservacion('');
      setEstadoNuevo('');
      setError(null);
    }
  }, [movement]);

  const submit = async () => {
    if (!movement) return;
    if (observacion.trim().length === 0) {
      setError('La observación es obligatoria.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await historyApi.correct(movement.id, {
        observacion: observacion.trim(),
        ...(estadoNuevo.trim() ? { estadoNuevo: estadoNuevo.trim() } : {}),
      });
      onDone();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo registrar la aclaración.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={movement !== null}
      onClose={saving ? () => undefined : onClose}
      title="Registrar aclaración"
      description={
        movement
          ? `${ENTITY_LABEL[movement.entidad]} · ${formatDateTime(movement.fecha)}`
          : undefined
      }
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={saving}>
            Registrar aclaración
          </Button>
        </>
      }
    >
      <div className="form">
        {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
        <AlertMessage tone="info">
          El historial es inmutable: no se edita ni se borra. La aclaración se agrega como un nuevo
          movimiento enlazado.
        </AlertMessage>
        <Field label="Observación" htmlFor="correction-observation" required>
          <textarea
            id="correction-observation"
            className="textarea"
            rows={3}
            value={observacion}
            onChange={(event) => {
              setObservacion(event.target.value);
              setError(null);
            }}
            placeholder="Ej. Se corrige el estado registrado por error de digitación."
          />
        </Field>
        <Field
          label="Estado nuevo (opcional)"
          htmlFor="correction-state"
          hint="Déjalo vacío para conservar el estado actual."
        >
          <input
            id="correction-state"
            className="input"
            value={estadoNuevo}
            onChange={(event) => setEstadoNuevo(event.target.value)}
            placeholder="Ej. DISPONIBLE"
          />
        </Field>
      </div>
    </Modal>
  );
}
