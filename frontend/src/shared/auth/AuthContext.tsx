import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AuthUser, ChangePasswordInput, LoginInput } from '@labcontrol/contracts';
import { ApiError, setCsrfToken, setUnauthorizedHandler } from '../api/http-client';
import { authApi } from '../api/auth.api';

type AuthStatus = 'loading' | 'anonymous' | 'authenticated';

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  login: (input: LoginInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  changePassword: (input: ChangePasswordInput) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  useEffect(() => {
    let active = true;

    setUnauthorizedHandler(() => {
      setCsrfToken(null);
      setUser(null);
      setStatus('anonymous');
    });

    authApi
      .me()
      .then((response) => {
        if (!active) return;
        setCsrfToken(response.csrfToken);
        setUser(response.user);
        setStatus('authenticated');
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (!(error instanceof ApiError) || error.status !== 401) {
          // Un fallo de red deja la app en modo anónimo, pero sin bloquear la UI.
          console.error('No se pudo restaurar la sesión', error);
        }
        setCsrfToken(null);
        setUser(null);
        setStatus('anonymous');
      });

    return () => {
      active = false;
      setUnauthorizedHandler(null);
    };
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const response = await authApi.login(input);
    setCsrfToken(response.csrfToken);
    setUser(response.user);
    setStatus('authenticated');
    return response.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setCsrfToken(null);
      setUser(null);
      setStatus('anonymous');
    }
  }, []);

  const changePassword = useCallback(async (input: ChangePasswordInput) => {
    await authApi.changePassword(input);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, logout, changePassword }),
    [user, status, login, logout, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>.');
  }
  return context;
}
