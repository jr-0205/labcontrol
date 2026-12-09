import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import type { RolUsuario } from '@labcontrol/contracts';
import { useAuth } from '../auth/AuthContext';
import { ROLE_LABEL } from '../lib/labels';
import { initials } from '../lib/format';
import { ChangePasswordDialog } from './ChangePasswordDialog';
import { Icon } from './Icon';

interface NavItem {
  to: string;
  label: string;
  icon: string;
  roles: RolUsuario[];
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/catalogo', label: 'Catálogo', icon: 'catalog', roles: ['ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN'] },
  { to: '/solicitudes', label: 'Mis solicitudes', icon: 'requests', roles: ['ALUMNO'], end: true },
  { to: '/solicitudes/nueva', label: 'Nueva solicitud', icon: 'plus', roles: ['ALUMNO'] },
  { to: '/docente/bandeja', label: 'Bandeja', icon: 'inbox', roles: ['DOCENTE'] },
  { to: '/prestamos', label: 'Préstamos', icon: 'loans', roles: ['ENCARGADO'] },
  { to: '/admin', label: 'Administración', icon: 'admin', roles: ['ADMIN'] },
  { to: '/historial', label: 'Historial', icon: 'history', roles: ['ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN'] },
];

const PAGE_TITLES: Record<string, string> = {
  '/catalogo': 'Catálogo de equipos',
  '/solicitudes': 'Mis solicitudes',
  '/solicitudes/nueva': 'Nueva solicitud',
  '/docente/bandeja': 'Bandeja del docente',
  '/prestamos': 'Panel de préstamos',
  '/admin': 'Administración',
  '/historial': 'Historial y reportes',
};

export function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [menuOpen]);

  if (!user) return null;

  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.rol));
  const currentTitle = PAGE_TITLES[location.pathname] ?? 'LabControl';

  return (
    <div className="app-shell">
      <aside className={`sidebar${mobileOpen ? ' is-open' : ''}`}>
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            LC
          </span>
          <span className="brand__text">
            <strong>LabControl</strong>
            <small>Inventario y préstamos</small>
          </span>
        </div>

        <nav className="sidebar__nav" aria-label="Navegación principal">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item${isActive ? ' is-active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__role">
            <span className="sidebar__role-dot" aria-hidden="true" />
            {ROLE_LABEL[user.rol]}
          </div>
          <p className="sidebar__hint">Universidad · Laboratorio</p>
        </div>
      </aside>

      {mobileOpen ? (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Cerrar menú"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <div className="app-main">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              className="icon-btn topbar__menu"
              onClick={() => setMobileOpen((value) => !value)}
              aria-label="Abrir menú"
              aria-expanded={mobileOpen}
            >
              <Icon name="menu" />
            </button>
            <div className="topbar__heading">
              <span className="topbar__eyebrow">LabControl</span>
              <strong>{currentTitle}</strong>
            </div>
          </div>

          <div className="topbar__right" ref={menuRef}>
            <button
              type="button"
              className="user-chip"
              onClick={() => setMenuOpen((value) => !value)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span className="avatar" aria-hidden="true">
                {initials(user.nombre)}
              </span>
              <span className="user-chip__text">
                <strong>{user.nombre}</strong>
                <small>{ROLE_LABEL[user.rol]}</small>
              </span>
              <Icon name="chevron" size={16} />
            </button>

            {menuOpen ? (
              <div className="menu" role="menu">
                <div className="menu__header">
                  <strong>{user.nombre}</strong>
                  <span>{user.email}</span>
                </div>
                <button
                  type="button"
                  className="menu__item"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setPasswordOpen(true);
                  }}
                >
                  <Icon name="key" size={16} />
                  Cambiar contraseña
                </button>
                <button
                  type="button"
                  className="menu__item menu__item--danger"
                  role="menuitem"
                  onClick={() => void logout()}
                >
                  <Icon name="logout" size={16} />
                  Cerrar sesión
                </button>
              </div>
            ) : null}
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>

      <ChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </div>
  );
}
