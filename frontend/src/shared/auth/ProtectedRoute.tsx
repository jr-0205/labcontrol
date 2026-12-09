import { Navigate, useLocation } from 'react-router-dom';
import type { RolUsuario } from '@labcontrol/contracts';
import { useAuth } from './AuthContext';
import { FullScreenLoader } from '../components/Spinner';

interface ProtectedRouteProps {
  roles?: RolUsuario[];
  children: React.ReactNode;
}

export function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <FullScreenLoader label="Restaurando tu sesión…" />;
  }

  if (status === 'anonymous' || !user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  if (roles && !roles.includes(user.rol)) {
    return <Navigate to="/sin-permiso" replace />;
  }

  return <>{children}</>;
}
