import { useEffect, useState } from 'react';
import type { RolUsuario } from '@labcontrol/contracts';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { EmptyState } from '../../shared/components/EmptyState';
import { Field } from '../../shared/components/Field';
import { Modal } from '../../shared/components/Modal';
import { SkeletonRows } from '../../shared/components/Spinner';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { Tabs } from '../../shared/components/Tabs';
import { useToast } from '../../shared/components/Toast';
import { formatDateTime } from '../../shared/lib/format';
import { ROLE_LABEL } from '../../shared/lib/labels';
import { useApi } from '../../shared/lib/use-api';
import { useDebouncedValue } from '../../shared/lib/use-debounce';
import { adminApi, type AdminUser } from './admin.api';

const ROLES: RolUsuario[] = ['ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN'];

export function UsersTab() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [rol, setRol] = useState('');
  const [activo, setActivo] = useState('');
  const [form, setForm] = useState<{ mode: 'create' | 'edit'; user: AdminUser | null } | null>(null);
  const [toDeactivate, setToDeactivate] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);
  const debounced = useDebouncedValue(search, 300);

  const users = useApi(
    () =>
      adminApi.listUsers({
        q: debounced || undefined,
        rol: rol || undefined,
        activo: activo === '' ? undefined : (activo as 'true' | 'false'),
        limit: 200,
      }),
    [debounced, rol, activo]
  );

  const deactivate = async () => {
    if (!toDeactivate) return;
    setBusy(true);
    try {
      await adminApi.updateUser(toDeactivate.id, { activo: false });
      toast.success('Usuario desactivado. Sus sesiones se cerraron.');
      setToDeactivate(null);
      users.reload();
    } catch (error) {
      toast.error(isApiError(error) ? error.message : 'No se pudo desactivar el usuario.');
    } finally {
      setBusy(false);
    }
  };

  const reactivate = async (user: AdminUser) => {
    try {
      await adminApi.updateUser(user.id, { activo: true });
      toast.success('Usuario activado.');
      users.reload();
    } catch (error) {
      toast.error(isApiError(error) ? error.message : 'No se pudo activar el usuario.');
    }
  };

  const items = users.data?.items ?? [];

  return (
    <div className="stack-sm">
      <div className="toolbar">
        <div className="search">
          <input
            type="search"
            className="search__input"
            placeholder="Buscar por nombre o correo…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Buscar usuarios"
          />
        </div>
        <select className="select" value={rol} onChange={(event) => setRol(event.target.value)} aria-label="Filtrar por rol">
          <option value="">Todos los roles</option>
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABEL[role]}
            </option>
          ))}
        </select>
        <select
          className="select"
          value={activo}
          onChange={(event) => setActivo(event.target.value)}
          aria-label="Filtrar por estado"
        >
          <option value="">Todos</option>
          <option value="true">Activos</option>
          <option value="false">Inactivos</option>
        </select>
        <Button
          variant="primary"
          size="sm"
          onClick={() => setForm({ mode: 'create', user: null })}
          aria-label="Nuevo usuario"
        >
          + Nuevo usuario
        </Button>
        <span className="toolbar__count">{users.data?.total ?? 0} usuarios</span>
      </div>

      {users.error ? (
        <AlertMessage tone="error">{users.error.message}</AlertMessage>
      ) : users.loading ? (
        <SkeletonRows rows={5} />
      ) : items.length === 0 ? (
        <EmptyState title="Sin usuarios" description="No hay usuarios que coincidan con los filtros." />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th className="table__actions">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((user) => (
                <tr key={user.id}>
                  <td>{user.nombre}</td>
                  <td className="muted">{user.email}</td>
                  <td>{ROLE_LABEL[user.rol]}</td>
                  <td>
                    <StatusBadge
                      state={user.activo ? 'ACTIVO' : 'INACTIVO'}
                      label={user.activo ? 'Activo' : 'Inactivo'}
                      tone={user.activo ? 'success' : 'neutral'}
                    />
                  </td>
                  <td className="table__actions">
                    <Button variant="ghost" size="sm" onClick={() => setForm({ mode: 'edit', user })}>
                      Editar
                    </Button>
                    {user.activo ? (
                      <Button variant="danger" size="sm" onClick={() => setToDeactivate(user)}>
                        Desactivar
                      </Button>
                    ) : (
                      <Button variant="secondary" size="sm" onClick={() => void reactivate(user)}>
                        Activar
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <UserFormModal
        state={form}
        onClose={() => setForm(null)}
        onSaved={() => {
          setForm(null);
          users.reload();
        }}
      />

      <ConfirmDialog
        open={toDeactivate !== null}
        title="Desactivar usuario"
        description={
          toDeactivate
            ? `${toDeactivate.nombre} perderá el acceso y se cerrarán sus sesiones activas. ¿Deseas continuar?`
            : undefined
        }
        confirmLabel="Sí, desactivar"
        tone="danger"
        loading={busy}
        onConfirm={() => void deactivate()}
        onClose={() => (busy ? undefined : setToDeactivate(null))}
      />
    </div>
  );
}

function UserFormModal({
  state,
  onClose,
  onSaved,
}: {
  state: { mode: 'create' | 'edit'; user: AdminUser | null } | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const editing = state?.mode === 'edit';
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<RolUsuario>('ALUMNO');
  const [activo, setActivo] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!state) return;
    setNombre(state.user?.nombre ?? '');
    setEmail(state.user?.email ?? '');
    setPassword('');
    setRol(state.user?.rol ?? 'ALUMNO');
    setActivo(state.user?.activo ?? true);
    setError(null);
  }, [state]);

  const submit = async () => {
    if (nombre.trim().length === 0) {
      setError('El nombre es obligatorio.');
      return;
    }
    if (!editing && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Ingresa un correo válido.');
      return;
    }
    if (!editing && password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editing && state?.user) {
        await adminApi.updateUser(state.user.id, {
          nombre: nombre.trim(),
          rol,
          activo,
        });
        toast.success('Usuario actualizado.');
      } else {
        await adminApi.createUser({
          nombre: nombre.trim(),
          email: email.trim().toLowerCase(),
          rol,
          password,
          activo,
        });
        toast.success('Usuario creado.');
      }
      onSaved();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo guardar el usuario.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={state !== null}
      onClose={saving ? () => undefined : onClose}
      title={editing ? 'Editar usuario' : 'Nuevo usuario'}
      description={editing ? state?.user?.email : 'Crea una cuenta con rol y contraseña inicial.'}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={saving}>
            {editing ? 'Guardar cambios' : 'Crear usuario'}
          </Button>
        </>
      }
    >
      <div className="form">
        {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
        <Field label="Nombre completo" htmlFor="user-nombre" required>
          <input
            id="user-nombre"
            className="input"
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
          />
        </Field>
        {!editing ? (
          <Field label="Correo institucional" htmlFor="user-email" required>
            <input
              id="user-email"
              type="email"
              className="input"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
        ) : null}
        <div className="form-row">
          <Field label="Rol" htmlFor="user-rol" required>
            <select
              id="user-rol"
              className="select"
              value={rol}
              onChange={(event) => setRol(event.target.value as RolUsuario)}
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABEL[role]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Estado" htmlFor="user-activo" required>
            <select
              id="user-activo"
              className="select"
              value={activo ? 'true' : 'false'}
              onChange={(event) => setActivo(event.target.value === 'true')}
            >
              <option value="true">Activo</option>
              <option value="false">Inactivo</option>
            </select>
          </Field>
        </div>
        {!editing ? (
          <Field label="Contraseña inicial" htmlFor="user-password" required hint="Mínimo 8 caracteres.">
            <input
              id="user-password"
              type="password"
              className="input"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
        ) : null}
      </div>
    </Modal>
  );
}

export type { AdminUser };
export { ROLES as USER_ROLES };
