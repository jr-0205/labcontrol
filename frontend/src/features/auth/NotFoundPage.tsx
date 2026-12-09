import { Link } from 'react-router-dom';
import { useAuth } from '../../shared/auth/AuthContext';
import { homeForRole } from '../../shared/auth/role-home';

export function NotFoundPage() {
  const { user } = useAuth();
  const home = user ? homeForRole(user.rol) : '/login';

  return (
    <div className="status-page">
      <div className="status-page__code">404</div>
      <h1>Página no encontrada</h1>
      <p>La dirección que buscas no existe o fue movida. Revisa el enlace o vuelve al inicio.</p>
      <div className="status-page__actions">
        <Link className="btn btn--primary btn--md" to={home}>
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
