import { useEffect, useState } from 'react';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { SkeletonRows } from '../../shared/components/Spinner';
import { StatCard } from '../../shared/components/StatCard';
import { useToast } from '../../shared/components/Toast';
import { formatDateTime } from '../../shared/lib/format';
import { useApi } from '../../shared/lib/use-api';
import { adminApi, type ParameterDto } from './admin.api';

export function ParametersTab() {
  const toast = useToast();
  const parameters = useApi(() => adminApi.listParameters(), []);
  const limits = useApi(() => adminApi.getLimits(), []);

  const items = parameters.data?.items ?? [];

  return (
    <div className="stack">
      <section>
        <h2 className="subsection-title">Límites vigentes</h2>
        {limits.loading ? (
          <SkeletonRows rows={1} />
        ) : limits.error ? (
          <AlertMessage tone="error">{limits.error.message}</AlertMessage>
        ) : limits.data ? (
          <div className="stat-grid">
            <StatCard
              label="Máx. equipos por solicitud"
              value={limits.data.limits.maxEquiposPorSolicitud}
              hint="RN-08"
              tone="info"
            />
            <StatCard
              label="Máx. solicitudes activas"
              value={limits.data.limits.maxSolicitudesActivasAlumno}
              hint="RN-17"
              tone="warning"
            />
            <StatCard
              label="Caducidad de solicitudes"
              value={`${limits.data.limits.horasHabilesCaducidad} h hábiles`}
              hint="RN-10"
              tone="success"
            />
            <StatCard
              label="Solo días lun–vie"
              value={limits.data.limits.diasHabilesLunVie ? 'Sí' : 'No'}
              hint="D-09"
            />
          </div>
        ) : null}
      </section>

      <section>
        <h2 className="subsection-title">Parámetros configurables</h2>
        {parameters.error ? (
          <AlertMessage tone="error">{parameters.error.message}</AlertMessage>
        ) : parameters.loading ? (
          <SkeletonRows rows={4} />
        ) : items.length === 0 ? (
          <EmptyState title="Sin parámetros" description="No hay parámetros registrados." />
        ) : (
          <div className="stack-sm">
            {items.map((parameter) => (
              <ParameterRow
                key={parameter.clave}
                parameter={parameter}
                onSaved={() => {
                  parameters.reload();
                  limits.reload();
                  toast.success('Parámetro actualizado.');
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ParameterRow({ parameter, onSaved }: { parameter: ParameterDto; onSaved: () => void }) {
  const [value, setValue] = useState(parameter.valor);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setValue(parameter.valor);
  }, [parameter.valor]);

  const dirty = value !== parameter.valor;

  const save = async () => {
    if (value.trim().length === 0) {
      setError('El valor es obligatorio.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await adminApi.updateParameter(parameter.clave, { valor: value.trim() });
      onSaved();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo actualizar el parámetro.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="parameter-row">
      <div className="parameter-row__info">
        <div className="parameter-row__head">
          <code className="parameter-row__clave">{parameter.clave}</code>
          <span className="badge badge--neutral">{parameter.tipo}</span>
        </div>
        <p className="muted">{parameter.descripcion}</p>
        <span className="muted parameter-row__date">
          Actualizado: {formatDateTime(parameter.actualizadoEn)}
        </span>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      <div className="parameter-row__editor">
        {parameter.tipo === 'BOOLEAN' ? (
          <select
            className="select"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-label={`Valor de ${parameter.clave}`}
          >
            <option value="true">true</option>
            <option value="false">false</option>
          </select>
        ) : (
          <input
            className="input"
            type={parameter.tipo === 'INT' ? 'number' : 'text'}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-label={`Valor de ${parameter.clave}`}
          />
        )}
        <Button
          variant={dirty ? 'primary' : 'secondary'}
          size="sm"
          onClick={save}
          loading={saving}
          disabled={!dirty}
        >
          Guardar
        </Button>
      </div>
    </article>
  );
}
