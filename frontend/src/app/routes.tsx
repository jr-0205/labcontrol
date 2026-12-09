import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../shared/auth/ProtectedRoute';
import { Layout } from '../shared/components/Layout';
import { AdminPage } from '../features/admin/AdminPage';
import { ForbiddenPage } from '../features/auth/ForbiddenPage';
import { LoginPage } from '../features/auth/LoginPage';
import { NotFoundPage } from '../features/auth/NotFoundPage';
import { RoleHome } from '../features/auth/RoleHome';
import { CatalogPage } from '../features/catalog/CatalogPage';
import { HistoryPage } from '../features/history/HistoryPage';
import { LoansDeskPage } from '../features/loans/LoansDeskPage';
import { MyRequestsPage } from '../features/requests/MyRequestsPage';
import { NewRequestPage } from '../features/requests/NewRequestPage';
import { TeacherInboxPage } from '../features/teacher/TeacherInboxPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/sin-permiso" element={<ForbiddenPage />} />

      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<RoleHome />} />
        <Route path="/catalogo" element={<CatalogPage />} />
        <Route
          path="/solicitudes"
          element={
            <ProtectedRoute roles={['ALUMNO']}>
              <MyRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/solicitudes/nueva"
          element={
            <ProtectedRoute roles={['ALUMNO']}>
              <NewRequestPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/docente/bandeja"
          element={
            <ProtectedRoute roles={['DOCENTE']}>
              <TeacherInboxPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/prestamos"
          element={
            <ProtectedRoute roles={['ENCARGADO']}>
              <LoansDeskPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <AdminPage />
            </ProtectedRoute>
          }
        />
        <Route path="/historial" element={<HistoryPage />} />
        <Route path="*" element={<Navigate to="/no-encontrado" replace />} />
      </Route>

      <Route path="/no-encontrado" element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
