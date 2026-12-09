import type {
  CreateGroupInput,
  CreateUserInput,
  GroupSummary,
  ParameterLimits,
  UpdateParameterInput,
  UpdateUserInput,
  UserSummary,
} from '@labcontrol/contracts';
import { api, buildQuery } from '../../shared/api/http-client';
import type { Paginated, Category, Equipment } from '../catalog/catalog.api';

export type AdminUser = UserSummary;
export type AdminGroup = GroupSummary;

export interface ParameterDto {
  clave: string;
  valor: string;
  tipo: 'INT' | 'BOOLEAN' | 'STRING';
  descripcion: string;
  actualizadoEn: string;
}

export interface ListUsersParams {
  rol?: string;
  activo?: 'true' | 'false';
  q?: string;
  limit?: number;
  offset?: number;
}

export const adminApi = {
  listUsers(params: ListUsersParams = {}): Promise<Paginated<AdminUser>> {
    const query: Record<string, string | number | undefined> = {};
    if (params.rol) query['rol'] = params.rol;
    if (params.activo) query['activo'] = params.activo;
    if (params.q) query['q'] = params.q;
    if (params.limit) query['limit'] = params.limit;
    if (params.offset) query['offset'] = params.offset;
    return api.get<Paginated<AdminUser>>(`/users${buildQuery(query)}`);
  },
  createUser(input: CreateUserInput): Promise<{ user: AdminUser }> {
    return api.post<{ user: AdminUser }>('/users', input);
  },
  updateUser(id: string, input: UpdateUserInput): Promise<{ user: AdminUser }> {
    return api.patch<{ user: AdminUser }>(`/users/${id}`, input);
  },

  listGroups(): Promise<{ items: AdminGroup[] }> {
    return api.get<{ items: AdminGroup[] }>('/groups');
  },
  createGroup(input: CreateGroupInput): Promise<{ group: AdminGroup }> {
    return api.post<{ group: AdminGroup }>('/groups', input);
  },
  updateStudents(id: string, alumnoIds: string[]): Promise<{ group: AdminGroup }> {
    return api.put<{ group: AdminGroup }>(`/groups/${id}/students`, { alumnoIds });
  },

  createCategory(input: { nombre: string; descripcion?: string }): Promise<{ categoria: Category }> {
    return api.post<{ categoria: Category }>('/categories', input);
  },
  updateCategory(
    id: string,
    input: { nombre?: string; descripcion?: string; activo?: boolean }
  ): Promise<{ categoria: Category }> {
    return api.patch<{ categoria: Category }>(`/categories/${id}`, input);
  },

  createEquipment(input: {
    codigoInventario: string;
    nombre: string;
    descripcion?: string;
    categoriaId: string;
  }): Promise<{ equipo: Equipment }> {
    return api.post<{ equipo: Equipment }>('/equipment', input);
  },
  updateEquipment(
    id: string,
    input: { nombre?: string; descripcion?: string; categoriaId?: string }
  ): Promise<{ equipo: Equipment }> {
    return api.patch<{ equipo: Equipment }>(`/equipment/${id}`, input);
  },
  decommissionEquipment(id: string, motivo: string): Promise<{ equipo: Equipment }> {
    return api.post<{ equipo: Equipment }>(`/equipment/${id}/decommission`, { motivo });
  },

  listParameters(): Promise<{ items: ParameterDto[] }> {
    return api.get<{ items: ParameterDto[] }>('/parameters');
  },
  getLimits(): Promise<{ limits: ParameterLimits }> {
    return api.get<{ limits: ParameterLimits }>('/parameters/limits');
  },
  updateParameter(clave: string, input: UpdateParameterInput): Promise<{ parametro: ParameterDto }> {
    return api.patch<{ parametro: ParameterDto }>(`/parameters/${encodeURIComponent(clave)}`, input);
  },
};
