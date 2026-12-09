import { Navigate } from 'react-router-dom';
import { useAuth } from '../../shared/auth/AuthContext';
import { homeForRole } from '../../shared/auth/role-home';
import { FullScreenLoader } from '../../shared/components/Spinner';

export function RoleHome() {
  const { user, status } = useAuth();
  if (status === 'loading') return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={homeForRole(user.rol)} replace />;
}
