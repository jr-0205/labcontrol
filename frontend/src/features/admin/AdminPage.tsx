import { useState } from 'react';
import { PageHeader } from '../../shared/components/PageHeader';
import { Tabs } from '../../shared/components/Tabs';
import { GroupsTab } from './GroupsTab';
import { InventoryAdminTab } from './InventoryAdminTab';
import { ParametersTab } from './ParametersTab';
import { RequestsAdminTab } from './RequestsAdminTab';
import { UsersTab } from './UsersTab';

export function AdminPage() {
  const [tab, setTab] = useState('usuarios');

  return (
    <div className="stack">
      <PageHeader
        eyebrow="Administrador"
        title="Administración"
        description="Gestiona usuarios, grupos, inventario, parámetros y solicitudes del sistema."
      />

      <Tabs
        items={[
          { id: 'usuarios', label: 'Usuarios' },
          { id: 'grupos', label: 'Grupos' },
          { id: 'inventario', label: 'Inventario' },
          { id: 'parametros', label: 'Parámetros' },
          { id: 'solicitudes', label: 'Solicitudes' },
        ]}
        value={tab}
        onChange={setTab}
        ariaLabel="Secciones de administración"
      />

      {tab === 'usuarios' ? <UsersTab /> : null}
      {tab === 'grupos' ? <GroupsTab /> : null}
      {tab === 'inventario' ? <InventoryAdminTab /> : null}
      {tab === 'parametros' ? <ParametersTab /> : null}
      {tab === 'solicitudes' ? <RequestsAdminTab /> : null}
    </div>
  );
}
