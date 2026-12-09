import type {
  AuthUser,
  ChangePasswordInput,
  LoginInput,
  LoginResponse,
} from '@labcontrol/contracts';
import { api, type RequestOptions } from './http-client';

export const authApi = {
  login(input: LoginInput): Promise<LoginResponse> {
    return api.post<LoginResponse>('/auth/login', input);
  },
  me(options?: RequestOptions): Promise<LoginResponse> {
    return api.get<LoginResponse>('/auth/me', { suppressUnauthorized: true, ...options });
  },
  logout(): Promise<{ status: string }> {
    return api.post<{ status: string }>('/auth/logout');
  },
  changePassword(input: ChangePasswordInput): Promise<{ status: string }> {
    return api.patch<{ status: string }>('/auth/password', input);
  },
};

export type { AuthUser };
