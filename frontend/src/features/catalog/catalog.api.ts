import {
  CategorySchema,
  EquipmentSchema,
  type ListEquipmentQuery,
} from '@labcontrol/contracts';
import type { z } from 'zod';
import { api, buildQuery } from '../../shared/api/http-client';

export type Category = z.infer<typeof CategorySchema>;
export type Equipment = z.infer<typeof EquipmentSchema>;

export interface Paginated<T> {
  items: T[];
  total: number;
}

export interface Incident {
  id: string;
  equipoId: string;
  prestamoId: string | null;
  descripcion: string;
  severidad: 'BAJA' | 'MEDIA' | 'ALTA';
  validada: boolean;
  observacionValidacion: string | null;
  fechaReporte: string;
  equipo: { id: string; codigoInventario: string; nombre: string };
  reportadoPor: { id: string; nombre: string; email: string };
  validadoPor: { id: string; nombre: string; email: string } | null;
}

export const catalogApi = {
  listCategories(): Promise<{ items: Category[] }> {
    return api.get<{ items: Category[] }>('/categories');
  },
  listEquipment(query: Partial<ListEquipmentQuery> = {}): Promise<Paginated<Equipment>> {
    const params: Record<string, string | number | boolean | undefined> = {};
    if (query.q) params['q'] = query.q;
    if (query.categoriaId) params['categoriaId'] = query.categoriaId;
    if (query.estado) params['estado'] = query.estado;
    if (query.onlyAvailable) params['onlyAvailable'] = query.onlyAvailable;
    if (query.limit) params['limit'] = query.limit;
    if (query.offset) params['offset'] = query.offset;
    return api.get<Paginated<Equipment>>(`/equipment${buildQuery(params)}`);
  },
  createIncident(input: {
    equipoId: string;
    prestamoId?: string;
    descripcion: string;
    severidad: 'BAJA' | 'MEDIA' | 'ALTA';
  }): Promise<{ incidencia: Incident }> {
    return api.post<{ incidencia: Incident }>('/incidents', input);
  },
  listIncidents(query: { validada?: 'true' | 'false'; equipoId?: string } = {}): Promise<
    Paginated<Incident>
  > {
    const params: Record<string, string | undefined> = {};
    if (query.validada) params['validada'] = query.validada;
    if (query.equipoId) params['equipoId'] = query.equipoId;
    return api.get<Paginated<Incident>>(`/incidents${buildQuery(params)}`);
  },
  validateIncident(id: string, observacion: string): Promise<{ incidencia: Incident }> {
    return api.post<{ incidencia: Incident }>(`/incidents/${id}/validate`, { observacion });
  },
};

export function useCategoryLookup(categories: Category[] | null): (id: string) => string {
  const map = new Map((categories ?? []).map((category) => [category.id, category.nombre]));
  return (id: string) => map.get(id) ?? 'Sin categoría';
}
