import type {
  AnnulRequestInput,
  CreateRequestInput,
  DecisionInput,
  ListRequestsQuery,
  ReassignRequestInput,
  RejectRequestInput,
} from '@labcontrol/contracts';
import { api, buildQuery, type RequestOptions } from '../../shared/api/http-client';
import type { Paginated } from '../catalog/catalog.api';

export interface RequestUser {
  id: string;
  nombre: string;
  email: string;
  rol?: string;
  activo?: boolean;
}

export interface RequestEquipment {
  id: string;
  codigoInventario: string;
  nombre: string;
  estado: string;
  activo: boolean;
}

export interface RequestDto {
  id: string;
  alumnoId: string;
  docenteId: string;
  grupoId: string;
  estado: string;
  motivo: string;
  fechaSolicitud: string;
  fechaDevolucionPrevista: string;
  observacionDecision: string | null;
  decididoEn: string | null;
  alumno: RequestUser;
  docente: RequestUser;
  grupo: { id: string; nombre: string; docenteId: string };
  equipos: RequestEquipment[];
}

function toQuery(query: Partial<ListRequestsQuery>): string {
  const params: Record<string, string | number | undefined> = {};
  if (query.estado) params['estado'] = query.estado;
  if (query.alumnoId) params['alumnoId'] = query.alumnoId;
  if (query.grupoId) params['grupoId'] = query.grupoId;
  if (query.q) params['q'] = query.q;
  if (query.limit) params['limit'] = query.limit;
  if (query.offset) params['offset'] = query.offset;
  return buildQuery(params);
}

export const requestsApi = {
  list(query: Partial<ListRequestsQuery> = {}): Promise<Paginated<RequestDto>> {
    return api.get<Paginated<RequestDto>>(`/requests${toQuery(query)}`);
  },
  get(id: string, options?: RequestOptions): Promise<{ solicitud: RequestDto }> {
    return api.get<{ solicitud: RequestDto }>(`/requests/${id}`, options);
  },
  create(input: CreateRequestInput): Promise<{ solicitud: RequestDto }> {
    return api.post<{ solicitud: RequestDto }>('/requests', input);
  },
  cancel(id: string, input: DecisionInput = {}): Promise<{ solicitud: RequestDto }> {
    return api.post<{ solicitud: RequestDto }>(`/requests/${id}/cancel`, input);
  },
  authorize(id: string, input: DecisionInput = {}): Promise<{ solicitud: RequestDto }> {
    return api.post<{ solicitud: RequestDto }>(`/requests/${id}/authorize`, input);
  },
  reject(id: string, input: RejectRequestInput): Promise<{ solicitud: RequestDto }> {
    return api.post<{ solicitud: RequestDto }>(`/requests/${id}/reject`, input);
  },
  annul(id: string, input: AnnulRequestInput): Promise<{ solicitud: RequestDto }> {
    return api.post<{ solicitud: RequestDto }>(`/requests/${id}/annul`, input);
  },
  reassign(id: string, input: ReassignRequestInput): Promise<{ solicitud: RequestDto }> {
    return api.post<{ solicitud: RequestDto }>(`/requests/${id}/reassign`, input);
  },
};
