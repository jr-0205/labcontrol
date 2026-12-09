import { useState } from 'react';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { EmptyState } from '../../shared/components/EmptyState';
import { SkeletonRows } from '../../shared/components/Spinner';
import { StatCard } from '../../shared/components/StatCard';
import { useApi } from '../../shared/lib/use-api';
import { ENTITY_LABEL } from '../../shared/lib/labels';
import { historyApi } from './history.api';

function Bars({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...entries.map(([, value]) => value), 1);
  return (
    <ul className="bars">
      {entries.map(([label, value]) => (
        <li key={label} className="bars__row">
          <span className="bars__label">{label}</span>
          <span className="bars__track">
            <span className="bars__fill" style={{ width: `${Math.max(6, (value / max) * 100)}%` }} />
          </span>
          <span className="bars__value">{value}</span>
        </li>
      ))}
    </ul>
  );
}

export function ReportsTab() {
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  const report = useApi(
    () =>
      historyApi.summary({
        desde: desde ? new Date(desde) : undefined,
        hasta: hasta ? new Date(`${hasta}T23:59:59`) : undefined,
      }),
    [desde, hasta]
  );

  const data = report.data?.reporte;

  const entityData = data
    ? Object.fromEntries(
        Object.entries(data.porEntidad).map(([key, value]) => [
          ENTITY_LABEL[key as keyof typeof ENTITY_LABEL] ?? key,
          value,
        ])
      )
    : {};

  return (
    <div className="stack">
      <div className="toolbar toolbar--wrap">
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
      </div>

      {report.error ? (
        <AlertMessage tone="error">{report.error.message}</AlertMessage>
      ) : report.loading ? (
        <SkeletonRows rows={3} />
      ) : !data || data.total === 0 ? (
        <EmptyState
          title="Sin datos en el periodo"
          description="Ajusta el rango de fechas para ver el reporte consolidado."
        />
      ) : (
        <>
          <div className="stat-grid">
            <StatCard label="Total de movimientos" value={data.total} tone="info" />
            <StatCard
              label="Entidades con actividad"
              value={Object.keys(data.porEntidad).length}
            />
            <StatCard label="Estados distintos" value={Object.keys(data.porEstado).length} />
            <StatCard label="Días con movimientos" value={Object.keys(data.porDia).length} />
          </div>

          <div className="report-grid">
            <section className="panel">
              <h2 className="panel__title">Movimientos por entidad</h2>
              <Bars data={entityData} />
            </section>
            <section className="panel">
              <h2 className="panel__title">Movimientos por estado</h2>
              <Bars data={data.porEstado} />
            </section>
          </div>

          <section className="panel">
            <h2 className="panel__title">Actividad por día</h2>
            <Bars data={data.porDia} />
          </section>
        </>
      )}
    </div>
  );
}
