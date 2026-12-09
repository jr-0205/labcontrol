import { Link } from 'react-router-dom';
import { useAuth } from '../../shared/auth/AuthContext';
import { homeForRole } from '../../shared/auth/role-home';

export function ForbiddenPage() {
  const { user } = useAuth();
  const home = user ? homeForRole(user.rol) : '/login';

  return (
    <div className="status-page">
      <div className="status-page__code">403</div>
      <h1>Sin permiso</h1>
      <p>Tu rol no tiene acceso a esta sección. Si crees que es un error, contacta al administrador.</p>
      <div className="status-page__actions">
        <Link className="btn btn--primary btn--md" to={home}>
          Volver al inicio
        </Link>
        <Link className="btn btn--ghost btn--md" to="/catalogo">
          Ver catálogo
        </Link>
      </div>
    </div>
  );
}
