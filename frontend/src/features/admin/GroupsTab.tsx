import { useEffect, useMemo, useState } from 'react';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { EmptyState } from '../../shared/components/EmptyState';
import { Field } from '../../shared/components/Field';
import { Modal } from '../../shared/components/Modal';
import { SkeletonRows } from '../../shared/components/Spinner';
import { useToast } from '../../shared/components/Toast';
import { useApi } from '../../shared/lib/use-api';
import { adminApi, type AdminGroup, type AdminUser } from './admin.api';

export function GroupsTab() {
  const toast = useToast();
  const groups = useApi(() => adminApi.listGroups(), []);
  const docentes = useApi(() => adminApi.listUsers({ rol: 'DOCENTE', activo: 'true', limit: 200 }), []);
  const [creating, setCreating] = useState(false);

  return (
    <div className="stack-sm">
      <div className="toolbar">
        <span className="toolbar__count">{groups.data?.items.length ?? 0} grupos</span>
        <Button variant="primary" size="sm" onClick={() => setCreating(true)}>
          + Nuevo grupo
        </Button>
      </div>

      {groups.error ? (
        <AlertMessage tone="error">{groups.error.message}</AlertMessage>
      ) : groups.loading ? (
        <SkeletonRows rows={4} />
      ) : (groups.data?.items.length ?? 0) === 0 ? (
        <EmptyState title="Sin grupos" description="Crea el primer grupo y asígnalo a un docente." />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Grupo</th>
                <th>Docente</th>
                <th>Alumnos</th>
                <th>Estado</th>
                <th className="table__actions">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {groups.data?.items.map((group) => (
                <GroupRow key={group.id} group={group} onChanged={groups.reload} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CreateGroupModal
        open={creating}
        docentes={docentes.data?.items ?? []}
        onClose={() => setCreating(false)}
        onSaved={() => {
          setCreating(false);
          groups.reload();
          toast.success('Grupo creado.');
        }}
      />
    </div>
  );
}

function GroupRow({ group, onChanged }: { group: AdminGroup; onChanged: () => void }) {
  const [managing, setManaging] = useState(false);
  return (
    <tr>
      <td>{group.nombre}</td>
      <td>{group.docente.nombre}</td>
      <td>{group.totalAlumnos}</td>
      <td>{group.activo ? 'Activo' : 'Inactivo'}</td>
      <td className="table__actions">
        <Button variant="ghost" size="sm" onClick={() => setManaging(true)}>
          Gestionar alumnos
        </Button>
        <StudentsModal
          group={group}
          open={managing}
          onClose={() => setManaging(false)}
          onSaved={() => {
            setManaging(false);
            onChanged();
          }}
        />
      </td>
    </tr>
  );
}

function CreateGroupModal({
  open,
  docentes,
  onClose,
  onSaved,
}: {
  open: boolean;
  docentes: AdminUser[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [nombre, setNombre] = useState('');
  const [docenteId, setDocenteId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setNombre('');
      setDocenteId('');
      setError(null);
    }
  }, [open]);

  const submit = async () => {
    if (nombre.trim().length === 0) {
      setError('El nombre del grupo es obligatorio.');
      return;
    }
    if (!docenteId) {
      setError('Selecciona un docente.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await adminApi.createGroup({ nombre: nombre.trim(), docenteId });
      onSaved();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo crear el grupo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? () => undefined : onClose}
      title="Nuevo grupo"
      description="Los alumnos del grupo podrán solicitar equipos bajo la autorización del docente."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={saving}>
            Crear grupo
          </Button>
        </>
      }
    >
      <div className="form">
        {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
        <Field label="Nombre del grupo" htmlFor="group-nombre" required>
          <input
            id="group-nombre"
            className="input"
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            placeholder="Ej. 7B — Circuitos digitales"
          />
        </Field>
        <Field label="Docente" htmlFor="group-docente" required>
          <select
            id="group-docente"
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

function StudentsModal({
  group,
  open,
  onClose,
  onSaved,
}: {
  group: AdminGroup;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const students = useApi(() => adminApi.listUsers({ rol: 'ALUMNO', activo: 'true', limit: 200 }), []);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (open) {
      setSelected([]);
      setError(null);
      setConfirm(false);
    }
  }, [open]);

  const items = useMemo(() => students.data?.items ?? [], [students.data]);

  const toggle = (id: string) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    );
  };

  const perform = async () => {
    setSaving(true);
    setError(null);
    try {
      await adminApi.updateStudents(group.id, selected);
      setConfirm(false);
      onSaved();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo actualizar la matrícula.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={saving ? () => undefined : onClose}
        title={`Alumnos de ${group.nombre}`}
        description="Selecciona a todos los alumnos que deben quedar matriculados en el grupo."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={() => setConfirm(true)} loading={saving}>
              Guardar matrícula ({selected.length})
            </Button>
          </>
        }
      >
        <div className="stack-sm">
          <AlertMessage tone="warning" title="La lista reemplaza la matrícula actual">
            Marca a todos los alumnos que pertenecen al grupo. Los que no marques quedarán fuera.
          </AlertMessage>
          {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
          {students.loading ? (
            <SkeletonRows rows={4} />
          ) : students.error ? (
            <AlertMessage tone="error">{students.error.message}</AlertMessage>
          ) : items.length === 0 ? (
            <EmptyState title="No hay alumnos activos" description="Crea usuarios con rol Alumno primero." />
          ) : (
            <ul className="pick-list">
              {items.map((student) => {
                const checked = selected.includes(student.id);
                return (
                  <li key={student.id}>
                    <label className={`pick-item${checked ? ' is-checked' : ''}`}>
                      <input
                        type="checkbox"
                        className="pick-item__input"
                        checked={checked}
                        onChange={() => toggle(student.id)}
                      />
                      <span className="pick-item__check" aria-hidden="true">
                        {checked ? '✓' : ''}
                      </span>
                      <span className="pick-item__body">
                        <span className="pick-item__title">{student.nombre}</span>
                        <span className="pick-item__meta">{student.email}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirm}
        title="Guardar matrícula"
        description={`Se guardarán ${selected.length} alumno(s) en ${group.nombre}. La matrícula anterior será reemplazada. ¿Deseas continuar?`}
        confirmLabel="Sí, guardar"
        tone="warning"
        loading={saving}
        onConfirm={() => void perform()}
        onClose={() => (saving ? undefined : setConfirm(false))}
      />
    </>
  );
}
