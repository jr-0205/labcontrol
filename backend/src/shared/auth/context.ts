import type { RolUsuario } from '@labcontrol/contracts';

export interface AuthUser {
  id: string;
  nombre: string;
  email: string;
  rol: RolUsuario;
  activo: boolean;
}

export interface AuthContext {
  user: AuthUser;
  csrfToken: string;
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}
