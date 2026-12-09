import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../shared/auth/AuthContext';
import { ToastProvider } from '../shared/components/Toast';
import { AppRoutes } from './routes';

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
