import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../shared/auth/AuthContext';
import { useApi } from '../../shared/lib/use-api';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { Field } from '../../shared/components/Field';
import { Icon } from '../../shared/components/Icon';
import { Modal } from '../../shared/components/Modal';
import { PageHeader } from '../../shared/components/PageHeader';
import { SkeletonRows } from '../../shared/components/Spinner';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { useToast } from '../../shared/components/Toast';
import { catalogApi, type Category, type Equipment } from './catalog.api';
import { useDebouncedValue } from '../../shared/lib/use-debounce';

export function CatalogPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [detail, setDetail] = useState<Equipment | null>(null);
  const [incident, setIncident] = useState<Equipment | null>(null);
  const debouncedSearch = useDebouncedValue(search, 300);

  const categories = useApi(() => catalogApi.listCategories(), []);
  const equipment = useApi(
    () =>
      catalogApi.listEquipment({
        q: debouncedSearch || undefined,
        categoriaId: categoryId || undefined,
        onlyAvailable: onlyAvailable ? 'true' : undefined,
        limit: 200,
      }),
    [debouncedSearch, categoryId, onlyAvailable]
  );

  const categoryName = useMemo(() => {
    const map = new Map((categories.data?.items ?? []).map((item) => [item.id, item.nombre]));
    return (id: string) => map.get(id) ?? 'Sin categoría';
  }, [categories.data]);

  const items = equipment.data?.items ?? [];

  return (
    <div className="stack">
      <PageHeader
        eyebrow="Inventario"
        title="Catálogo de equipos"
        description="Consulta la disponibilidad actual del laboratorio y reporta incidencias."
        actions={
          user?.rol === 'ALUMNO' ? (
            <Link className="btn btn--primary btn--md" to="/solicitudes/nueva">
              <Icon name="plus" size={16} />
              Nueva solicitud
            </Link>
          ) : null
        }
      />

      <div className="toolbar">
        <div className="search">
          <Icon name="search" size={16} />
          <input
            type="search"
            className="search__input"
            placeholder="Buscar por nombre o código…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Buscar equipos"
          />
        </div>
        <select
          className="select"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          aria-label="Filtrar por categoría"
        >
          <option value="">Todas las categorías</option>
          {(categories.data?.items ?? []).map((category) => (
            <option key={category.id} value={category.id}>
              {category.nombre}
            </option>
          ))}
        </select>
        <label className="switch">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(event) => setOnlyAvailable(event.target.checked)}
          />
          <span className="switch__track" aria-hidden="true">
            <span className="switch__thumb" />
          </span>
          Solo disponibles
        </label>
        <span className="toolbar__count">
          {equipment.loading ? 'Cargando…' : `${equipment.data?.total ?? 0} equipos`}
        </span>
      </div>

      {equipment.error ? (
        <AlertMessage
          tone="error"
          title="No pudimos cargar el catálogo"
          action={
            <Button variant="secondary" size="sm" onClick={equipment.reload}>
              Reintentar
            </Button>
          }
        >
          {equipment.error.message}
        </AlertMessage>
      ) : null}

      {equipment.loading ? (
        <SkeletonRows rows={5} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No hay equipos que coincidan"
          description="Prueba con otro término de búsqueda o cambia los filtros."
        />
      ) : (
        <div className="card-grid">
          {items.map((item, index) => (
            <article
              key={item.id}
              className="equipment-card"
              style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
            >
              <div className="equipment-card__top">
                <span className="code-chip">{item.codigoInventario}</span>
                <StatusBadge state={item.estado} />
              </div>
              <h3 className="equipment-card__title">{item.nombre}</h3>
              <p className="equipment-card__category">{categoryName(item.categoriaId)}</p>
              <p className="equipment-card__description">
                {item.descripcion || 'Sin descripción registrada.'}
              </p>
              <div className="equipment-card__actions">
                <Button variant="ghost" size="sm" onClick={() => setDetail(item)}>
                  Ver detalle
                </Button>
                {user?.rol === 'ALUMNO' && item.estado === 'DISPONIBLE' && item.activo ? (
                  <Link className="btn btn--secondary btn--sm" to="/solicitudes/nueva">
                    Solicitar
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <EquipmentDetailModal
        equipment={detail}
        categoryName={detail ? categoryName(detail.categoriaId) : ''}
        onClose={() => setDetail(null)}
        onReport={() => {
          if (detail) {
            setIncident(detail);
            setDetail(null);
          }
        }}
      />

      <IncidentModal
        equipment={incident}
        onClose={() => setIncident(null)}
        onCreated={() => {
          setIncident(null);
          equipment.reload();
        }}
      />
    </div>
  );
}

function EquipmentDetailModal({
  equipment,
  categoryName,
  onClose,
  onReport,
}: {
  equipment: Equipment | null;
  categoryName: string;
  onClose: () => void;
  onReport: () => void;
}) {
  return (
    <Modal
      open={equipment !== null}
      onClose={onClose}
      title={equipment?.nombre ?? 'Equipo'}
      description={equipment ? `${equipment.codigoInventario} · ${categoryName}` : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cerrar
          </Button>
          <Button variant="secondary" onClick={onReport}>
            Reportar incidencia
          </Button>
        </>
      }
    >
      {equipment ? (
        <dl className="detail-list">
          <div>
            <dt>Estado</dt>
            <dd>
              <StatusBadge state={equipment.estado} />
            </dd>
          </div>
          <div>
            <dt>Activo</dt>
            <dd>{equipment.activo ? 'Sí' : 'No'}</dd>
          </div>
          <div className="detail-list__full">
            <dt>Descripción</dt>
            <dd>{equipment.descripcion || 'Sin descripción registrada.'}</dd>
          </div>
          {equipment.motivoBaja ? (
            <div className="detail-list__full">
              <dt>Motivo de baja</dt>
              <dd>{equipment.motivoBaja}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
    </Modal>
  );
}

function IncidentModal({
  equipment,
  onClose,
  onCreated,
}: {
  equipment: Equipment | null;
  onClose: () => void;
  onCreated: () => void;
}) {
  const toast = useToast();
  const [severity, setSeverity] = useState<'BAJA' | 'MEDIA' | 'ALTA'>('MEDIA');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const close = () => {
    setDescription('');
    setSeverity('MEDIA');
    setError(null);
    onClose();
  };

  const submit = async () => {
    if (!equipment) return;
    if (description.trim().length < 5) {
      setError('Describe la incidencia con al menos 5 caracteres.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await catalogApi.createIncident({
        equipoId: equipment.id,
        descripcion: description.trim(),
        severidad: severity,
      });
      toast.success('Incidencia reportada. El encargado la revisará.');
      setDescription('');
      setSeverity('MEDIA');
      onCreated();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo registrar la incidencia.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={equipment !== null}
      onClose={close}
      title="Reportar incidencia"
      description={equipment ? `${equipment.nombre} · ${equipment.codigoInventario}` : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={submit} loading={submitting}>
            Enviar reporte
          </Button>
        </>
      }
    >
      <div className="form">
        {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
        <Field label="Severidad" htmlFor="incident-severity" required>
          <select
            id="incident-severity"
            className="select"
            value={severity}
            onChange={(event) => setSeverity(event.target.value as typeof severity)}
          >
            <option value="BAJA">Baja</option>
            <option value="MEDIA">Media</option>
            <option value="ALTA">Alta</option>
          </select>
        </Field>
        <Field
          label="Descripción"
          htmlFor="incident-description"
          required
          hint="Indica qué ocurrió y en qué condiciones está el equipo."
        >
          <textarea
            id="incident-description"
            className="textarea"
            rows={4}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Ej. La pantalla presenta una grieta en la esquina superior."
          />
        </Field>
      </div>
    </Modal>
  );
}

export type { Category };
