import { zodResolver } from '@hookform/resolvers/zod';
import type { CreateRequestInput, ParameterLimits } from '@labcontrol/contracts';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { Field } from '../../shared/components/Field';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { SkeletonRows } from '../../shared/components/Spinner';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { useToast } from '../../shared/components/Toast';
import { toDateTimeLocal } from '../../shared/lib/format';
import { useDebouncedValue } from '../../shared/lib/use-debounce';
import { useApi } from '../../shared/lib/use-api';
import { adminApi } from '../admin/admin.api';
import { catalogApi, type Category, type Equipment } from '../catalog/catalog.api';
import { requestsApi } from './requests.api';

const ACTIVE_STATES = ['PENDIENTE', 'AUTORIZADA', 'EN_PRESTAMO'];

const formSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(5, 'Describe el motivo (mínimo 5 caracteres).')
    .max(1000, 'El motivo no puede superar 1000 caracteres.'),
  fechaDevolucionPrevista: z
    .string()
    .min(1, 'Selecciona la fecha de devolución.')
    .refine((value) => {
      const date = new Date(value);
      return !Number.isNaN(date.getTime()) && date.getTime() > Date.now();
    }, 'La fecha de devolución debe ser futura.'),
});

type FormValues = z.infer<typeof formSchema>;

export function NewRequestPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search, 250);

  const limits = useApi(() => adminApi.getLimits(), []);
  const categories = useApi(() => catalogApi.listCategories(), []);
  const equipment = useApi(
    () =>
      catalogApi.listEquipment({
        onlyAvailable: 'true',
        q: debouncedSearch || undefined,
        limit: 200,
      }),
    [debouncedSearch]
  );
  const myRequests = useApi(() => requestsApi.list({ limit: 100 }), []);

  const maxEquipos: number = limits.data?.limits.maxEquiposPorSolicitud ?? 20;
  const maxActivas: number = limits.data?.limits.maxSolicitudesActivasAlumno ?? 3;
  const activeCount = (myRequests.data?.items ?? []).filter((item) =>
    ACTIVE_STATES.includes(item.estado)
  ).length;
  const cupoAgotado = activeCount >= maxActivas;

  const categoryName = useMemo(() => {
    const map = new Map((categories.data?.items ?? []).map((item) => [item.id, item.nombre]));
    return (id: string) => map.get(id) ?? 'Sin categoría';
  }, [categories.data]);

  const available = equipment.data?.items ?? [];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { motivo: '', fechaDevolucionPrevista: '' },
  });

  const toggleEquipment = (item: Equipment) => {
    setSelectionError(null);
    setSelected((current) => {
      if (current.includes(item.id)) {
        return current.filter((id) => id !== item.id);
      }
      if (cupoAgotado) {
        setSelectionError('No puedes crear más solicitudes: alcanzaste tu cupo activo.');
        return current;
      }
      if (current.length >= maxEquipos) {
        setSelectionError(`Puedes seleccionar como máximo ${maxEquipos} equipos por solicitud.`);
        return current;
      }
      return [...current, item.id];
    });
  };

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null);
    setSelectionError(null);

    if (cupoAgotado) {
      setFailure(
        `Tienes ${activeCount} solicitudes activas y el máximo es ${maxActivas}. Cancela o espera el cierre de una.`
      );
      return;
    }
    if (selected.length === 0) {
      setSelectionError('Selecciona al menos un equipo del catálogo.');
      return;
    }

    const payload: CreateRequestInput = {
      equipoIds: selected,
      motivo: values.motivo,
      fechaDevolucionPrevista: new Date(values.fechaDevolucionPrevista),
    };

    try {
      await requestsApi.create(payload);
      toast.success('Solicitud enviada. Tu docente la revisará.');
      navigate('/solicitudes');
    } catch (error) {
      setFailure(isApiError(error) ? error.message : 'No se pudo crear la solicitud.');
    }
  });

  return (
    <div className="stack">
      <PageHeader
        eyebrow="Alumno"
        title="Nueva solicitud"
        description="Selecciona los equipos disponibles y describe para qué los necesitas."
        actions={
          <Link className="btn btn--ghost btn--md" to="/solicitudes">
            Mis solicitudes
          </Link>
        }
      />

      <div className="quota-bar">
        <div>
          <span className="quota-bar__label">Cupo de solicitudes activas</span>
          <strong className="quota-bar__value">
            {activeCount} / {maxActivas}
          </strong>
        </div>
        <div>
          <span className="quota-bar__label">Equipos seleccionados</span>
          <strong className="quota-bar__value">
            {selected.length} / {maxEquipos}
          </strong>
        </div>
        {limits.error ? (
          <span className="muted">No se pudieron cargar los límites vigentes.</span>
        ) : null}
      </div>

      {cupoAgotado ? (
        <AlertMessage tone="warning" title="Alcanzaste tu cupo activo">
          Tienes {activeCount} solicitudes activas (máximo {maxActivas}). Podrás crear otra cuando
          alguna se rechace, cancele o se devuelva.
        </AlertMessage>
      ) : null}

      <form className="request-layout" onSubmit={onSubmit} noValidate>
        <section className="panel">
          <div className="panel__header">
            <h2 className="panel__title">1. Equipos disponibles</h2>
            <div className="search search--sm">
              <Icon name="search" size={16} />
              <input
                type="search"
                className="search__input"
                placeholder="Buscar equipo…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Buscar equipos disponibles"
              />
            </div>
          </div>

          {equipment.loading ? (
            <SkeletonRows rows={4} />
          ) : equipment.error ? (
            <AlertMessage tone="error">{equipment.error.message}</AlertMessage>
          ) : available.length === 0 ? (
            <EmptyState
              title="No hay equipos disponibles"
              description="Todos los equipos están prestados, en revisión o de baja."
            />
          ) : (
            <ul className="pick-list">
              {available.map((item) => {
                const checked = selected.includes(item.id);
                const disabled = !checked && (cupoAgotado || selected.length >= maxEquipos);
                return (
                  <li key={item.id}>
                    <label className={`pick-item${checked ? ' is-checked' : ''}${disabled ? ' is-disabled' : ''}`}>
                      <input
                        type="checkbox"
                        className="pick-item__input"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => toggleEquipment(item)}
                      />
                      <span className="pick-item__check" aria-hidden="true">
                        {checked ? '✓' : ''}
                      </span>
                      <span className="pick-item__body">
                        <span className="pick-item__title">
                          <span className="code-chip">{item.codigoInventario}</span>
                          {item.nombre}
                        </span>
                        <span className="pick-item__meta">{categoryName(item.categoriaId)}</span>
                      </span>
                      <StatusBadge state={item.estado} />
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          {selectionError ? (
            <p className="form-error" role="alert">
              {selectionError}
            </p>
          ) : null}
        </section>

        <aside className="request-side">
          <section className="panel">
            <h2 className="panel__title">2. Detalles de la solicitud</h2>
            <div className="form">
              {failure ? (
                <AlertMessage tone="error" title="No se pudo enviar">
                  {failure}
                </AlertMessage>
              ) : null}

              <Field
                label="Motivo"
                htmlFor="motivo"
                required
                hint="Explica el uso que darás a los equipos."
                error={errors.motivo?.message}
              >
                <textarea
                  id="motivo"
                  className="textarea"
                  rows={4}
                  placeholder="Ej. Práctica de circuitos digitales del grupo 7B."
                  {...register('motivo')}
                />
              </Field>

              <Field
                label="Fecha y hora de devolución"
                htmlFor="fechaDevolucionPrevista"
                required
                hint="Debe ser posterior a ahora."
                error={errors.fechaDevolucionPrevista?.message}
              >
                <input
                  id="fechaDevolucionPrevista"
                  type="datetime-local"
                  className="input"
                  min={toDateTimeLocal()}
                  {...register('fechaDevolucionPrevista')}
                />
              </Field>

              <div className="selected-summary">
                <span>
                  {selected.length === 0
                    ? 'Aún no has seleccionado equipos.'
                    : `${selected.length} equipo(s) en la solicitud.`}
                </span>
                {selected.length > 0 ? (
                  <button type="button" className="link-btn" onClick={() => setSelected([])}>
                    Limpiar
                  </button>
                ) : null}
              </div>

              <Button
                type="submit"
                size="lg"
                block
                loading={isSubmitting}
                disabled={cupoAgotado}
              >
                Enviar solicitud
              </Button>
            </div>
          </section>
        </aside>
      </form>
    </div>
  );
}

export type { ParameterLimits, Category };
