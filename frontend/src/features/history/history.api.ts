import type {
  CorrectionInput,
  EntidadMovimiento,
  HistoryQuery,
  ReportSummaryQuery,
} from '@labcontrol/contracts';
import { api, buildQuery } from '../../shared/api/http-client';
import type { Paginated } from '../catalog/catalog.api';

export interface MovementDto {
  id: string;
  entidad: EntidadMovimiento;
  entidadId: string;
  estadoAnterior: string | null;
  estadoNuevo: string | null;
  usuarioId: string | null;
  esSistema: boolean;
  observacion: string | null;
  correctsMovementId: string | null;
  fecha: string;
}

export interface ReportSummary {
  desde: string | null;
  hasta: string | null;
  total: number;
  porEntidad: Record<string, number>;
  porEstado: Record<string, number>;
  porDia: Record<string, number>;
}

function historyQuery(query: Partial<HistoryQuery>): string {
  const params: Record<string, string | number | undefined> = {};
  if (query.entidad) params['entidad'] = query.entidad;
  if (query.entidadId) params['entidadId'] = query.entidadId;
  if (query.desde) params['desde'] = new Date(query.desde).toISOString();
  if (query.hasta) params['hasta'] = new Date(query.hasta).toISOString();
  if (query.limit) params['limit'] = query.limit;
  if (query.offset) params['offset'] = query.offset;
  return buildQuery(params);
}

export const historyApi = {
  list(query: Partial<HistoryQuery> = {}): Promise<Paginated<MovementDto>> {
    return api.get<Paginated<MovementDto>>(`/history${historyQuery(query)}`);
  },
  correct(id: string, input: CorrectionInput): Promise<{ movimiento: MovementDto }> {
    return api.post<{ movimiento: MovementDto }>(`/history/${id}/correction`, input);
  },
  summary(query: Partial<ReportSummaryQuery> = {}): Promise<{ reporte: ReportSummary }> {
    const params: Record<string, string | undefined> = {};
    if (query.desde) params['desde'] = new Date(query.desde).toISOString();
    if (query.hasta) params['hasta'] = new Date(query.hasta).toISOString();
    return api.get<{ reporte: ReportSummary }>(`/reports/summary${buildQuery(params)}`);
  },
};
