import { useEffect, useMemo, useState } from 'react';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { EmptyState } from '../../shared/components/EmptyState';
import { Field } from '../../shared/components/Field';
import { Modal } from '../../shared/components/Modal';
import { SkeletonRows } from '../../shared/components/Spinner';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { useToast } from '../../shared/components/Toast';
import { useApi } from '../../shared/lib/use-api';
import { catalogApi, type Category, type Equipment } from '../catalog/catalog.api';
import { adminApi } from './admin.api';

export function InventoryAdminTab() {
  const toast = useToast();
  const categories = useApi(() => catalogApi.listCategories(), []);
  const equipment = useApi(() => catalogApi.listEquipment({ limit: 200 }), []);
  const [categoryForm, setCategoryForm] = useState<{ mode: 'create' | 'edit'; category: Category | null } | null>(null);
  const [equipmentForm, setEquipmentForm] = useState<{ mode: 'create' | 'edit'; equipment: Equipment | null } | null>(null);
  const [toDecommission, setToDecommission] = useState<Equipment | null>(null);

  const categoryItems = categories.data?.items ?? [];
  const equipmentItems = equipment.data?.items ?? [];

  const categoryName = useMemo(() => {
    const map = new Map(categoryItems.map((category) => [category.id, category.nombre]));
    return (id: string) => map.get(id) ?? 'Sin categoría';
  }, [categoryItems]);

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel__header">
          <h2 className="panel__title">Categorías</h2>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCategoryForm({ mode: 'create', category: null })}
          >
            + Nueva categoría
          </Button>
        </div>
        {categories.loading ? (
          <SkeletonRows rows={2} />
        ) : categories.error ? (
          <AlertMessage tone="error">{categories.error.message}</AlertMessage>
        ) : categoryItems.length === 0 ? (
          <EmptyState title="Sin categorías" description="Crea una categoría para organizar el inventario." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Descripción</th>
                  <th className="table__actions">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {categoryItems.map((category) => (
                  <tr key={category.id}>
                    <td>{category.nombre}</td>
                    <td className="muted">{category.descripcion || '—'}</td>
                    <td className="table__actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setCategoryForm({ mode: 'edit', category })}
                      >
                        Editar
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel__header">
          <h2 className="panel__title">Equipos</h2>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setEquipmentForm({ mode: 'create', equipment: null })}
            disabled={categoryItems.length === 0}
          >
            + Nuevo equipo
          </Button>
        </div>
        {equipment.loading ? (
          <SkeletonRows rows={4} />
        ) : equipment.error ? (
          <AlertMessage tone="error">{equipment.error.message}</AlertMessage>
        ) : equipmentItems.length === 0 ? (
          <EmptyState title="Sin equipos" description="Registra el primer equipo del inventario." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Categoría</th>
                  <th>Estado</th>
                  <th className="table__actions">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {equipmentItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="code-chip">{item.codigoInventario}</span>
                    </td>
                    <td>{item.nombre}</td>
                    <td className="muted">{categoryName(item.categoriaId)}</td>
                    <td>
                      <StatusBadge state={item.estado} />
                    </td>
                    <td className="table__actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEquipmentForm({ mode: 'edit', equipment: item })}
                      >
                        Editar
                      </Button>
                      {item.estado !== 'BAJA' ? (
                        <Button variant="danger" size="sm" onClick={() => setToDecommission(item)}>
                          Dar de baja
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <CategoryFormModal
        state={categoryForm}
        onClose={() => setCategoryForm(null)}
        onSaved={() => {
          setCategoryForm(null);
          categories.reload();
          equipment.reload();
          toast.success('Categoría guardada.');
        }}
      />

      <EquipmentFormModal
        state={equipmentForm}
        categories={categoryItems}
        onClose={() => setEquipmentForm(null)}
        onSaved={() => {
          setEquipmentForm(null);
          equipment.reload();
          toast.success('Equipo guardado.');
        }}
      />

      <DecommissionModal
        equipment={toDecommission}
        onClose={() => setToDecommission(null)}
        onDone={() => {
          setToDecommission(null);
          equipment.reload();
          toast.success('Equipo dado de baja.');
        }}
      />
    </div>
  );
}

function CategoryFormModal({
  state,
  onClose,
  onSaved,
}: {
  state: { mode: 'create' | 'edit'; category: Category | null } | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = state?.mode === 'edit';
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [activo, setActivo] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!state) return;
    setNombre(state.category?.nombre ?? '');
    setDescripcion(state.category?.descripcion ?? '');
    setActivo(state.category?.activo ?? true);
    setError(null);
  }, [state]);

  const submit = async () => {
    if (nombre.trim().length === 0) {
      setError('El nombre es obligatorio.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editing && state?.category) {
        await adminApi.updateCategory(state.category.id, {
          nombre: nombre.trim(),
          descripcion: descripcion.trim(),
          activo,
        });
      } else {
        await adminApi.createCategory({
          nombre: nombre.trim(),
          ...(descripcion.trim() ? { descripcion: descripcion.trim() } : {}),
        });
      }
      onSaved();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo guardar la categoría.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={state !== null}
      onClose={saving ? () => undefined : onClose}
      title={editing ? 'Editar categoría' : 'Nueva categoría'}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={saving}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="form">
        {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
        <Field label="Nombre" htmlFor="category-nombre" required>
          <input
            id="category-nombre"
            className="input"
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
          />
        </Field>
        <Field label="Descripción" htmlFor="category-descripcion">
          <textarea
            id="category-descripcion"
            className="textarea"
            rows={3}
            value={descripcion}
            onChange={(event) => setDescripcion(event.target.value)}
          />
        </Field>
        {editing ? (
          <Field label="Activa" htmlFor="category-activa" required>
            <select
              id="category-activa"
              className="select"
              value={activo ? 'true' : 'false'}
              onChange={(event) => setActivo(event.target.value === 'true')}
            >
              <option value="true">Sí</option>
              <option value="false">No</option>
            </select>
          </Field>
        ) : null}
      </div>
    </Modal>
  );
}

function EquipmentFormModal({
  state,
  categories,
  onClose,
  onSaved,
}: {
  state: { mode: 'create' | 'edit'; equipment: Equipment | null } | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = state?.mode === 'edit';
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!state) return;
    setCodigo(state.equipment?.codigoInventario ?? '');
    setNombre(state.equipment?.nombre ?? '');
    setDescripcion(state.equipment?.descripcion ?? '');
    setCategoriaId(state.equipment?.categoriaId ?? '');
    setError(null);
  }, [state]);

  const submit = async () => {
    if (!editing && codigo.trim().length === 0) {
      setError('El código de inventario es obligatorio.');
      return;
    }
    if (nombre.trim().length === 0) {
      setError('El nombre es obligatorio.');
      return;
    }
    if (!categoriaId) {
      setError('Selecciona una categoría.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editing && state?.equipment) {
        await adminApi.updateEquipment(state.equipment.id, {
          nombre: nombre.trim(),
          descripcion: descripcion.trim(),
          categoriaId,
        });
      } else {
        await adminApi.createEquipment({
          codigoInventario: codigo.trim(),
          nombre: nombre.trim(),
          ...(descripcion.trim() ? { descripcion: descripcion.trim() } : {}),
          categoriaId,
        });
      }
      onSaved();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo guardar el equipo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={state !== null}
      onClose={saving ? () => undefined : onClose}
      title={editing ? 'Editar equipo' : 'Nuevo equipo'}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={saving}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="form">
        {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
        <Field label="Código de inventario" htmlFor="equipment-codigo" required>
          <input
            id="equipment-codigo"
            className="input"
            value={codigo}
            disabled={editing}
            onChange={(event) => setCodigo(event.target.value)}
            placeholder="Ej. LAB-OSC-01"
          />
        </Field>
        <Field label="Nombre" htmlFor="equipment-nombre" required>
          <input
            id="equipment-nombre"
            className="input"
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
          />
        </Field>
        <Field label="Categoría" htmlFor="equipment-categoria" required>
          <select
            id="equipment-categoria"
            className="select"
            value={categoriaId}
            onChange={(event) => setCategoriaId(event.target.value)}
          >
            <option value="">Selecciona una categoría</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.nombre}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Descripción" htmlFor="equipment-descripcion">
          <textarea
            id="equipment-descripcion"
            className="textarea"
            rows={3}
            value={descripcion}
            onChange={(event) => setDescripcion(event.target.value)}
          />
        </Field>
      </div>
    </Modal>
  );
}

function DecommissionModal({
  equipment,
  onClose,
  onDone,
}: {
  equipment: Equipment | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (equipment) {
      setMotivo('');
      setError(null);
      setConfirm(false);
    }
  }, [equipment]);

  const perform = async () => {
    if (!equipment) return;
    setSaving(true);
    setError(null);
    try {
      await adminApi.decommissionEquipment(equipment.id, motivo.trim());
      setConfirm(false);
      onDone();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo dar de baja el equipo.');
    } finally {
      setSaving(false);
    }
  };

  const submit = () => {
    if (motivo.trim().length < 3) {
      setError('Indica el motivo de la baja (mínimo 3 caracteres).');
      return;
    }
    setConfirm(true);
  };

  return (
    <>
      <Modal
        open={equipment !== null}
        onClose={saving ? () => undefined : onClose}
        title="Dar de baja el equipo"
        description={equipment ? `${equipment.nombre} · ${equipment.codigoInventario}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={submit} loading={saving}>
              Continuar
            </Button>
          </>
        }
      >
        <div className="form">
          {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
          <AlertMessage tone="warning">
            El equipo quedará inactivo y no podrá prestarse. La baja queda registrada en el
            historial.
          </AlertMessage>
          <Field label="Motivo" htmlFor="decommission-motivo" required>
            <textarea
              id="decommission-motivo"
              className="textarea"
              rows={3}
              value={motivo}
              onChange={(event) => {
                setMotivo(event.target.value);
                setError(null);
              }}
              placeholder="Ej. Avería irreparable del circuito principal."
            />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirm}
        title="Confirmar baja del equipo"
        description="Esta acción es definitiva para el inventario activo. ¿Deseas dar de baja el equipo?"
        confirmLabel="Sí, dar de baja"
        tone="danger"
        loading={saving}
        onConfirm={() => void perform()}
        onClose={() => (saving ? undefined : setConfirm(false))}
      />
    </>
  );
}
