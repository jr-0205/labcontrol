import type { DeliverLoanInput, ReturnLoanInput, ReviewEquipmentInput } from '@labcontrol/contracts';
import { api } from '../../shared/api/http-client';
import type { Paginated } from '../catalog/catalog.api';

export interface LoanEquipment {
  id: string;
  codigoInventario: string;
  nombre: string;
  estado: string;
  activo: boolean;
  estadoDevolucion: 'CONFORME' | 'DANADO' | null;
  observacion: string | null;
}

export interface LoanDto {
  id: string;
  solicitudId: string;
  estado: 'ACTIVO' | 'CERRADO';
  atrasado: boolean;
  fechaEntrega: string;
  fechaDevolucionReal: string | null;
  observacionDevolucion: string | null;
  solicitud: {
    id: string;
    estado: string;
    motivo: string;
    grupoId: string;
    fechaDevolucionPrevista: string;
    alumno: { id: string; nombre: string; email: string };
    grupo: { id: string; nombre: string };
  };
  encargadoEntrega: { id: string; nombre: string; email: string };
  encargadoDevolucion: { id: string; nombre: string; email: string } | null;
  equipos: LoanEquipment[];
}

export const loansApi = {
  list(): Promise<Paginated<LoanDto>> {
    return api.get<Paginated<LoanDto>>('/loans');
  },
  deliver(input: DeliverLoanInput): Promise<{ prestamo: LoanDto }> {
    return api.post<{ prestamo: LoanDto }>('/loans/deliver', input);
  },
  returnLoan(id: string, input: ReturnLoanInput): Promise<{ prestamo: LoanDto }> {
    return api.post<{ prestamo: LoanDto }>(`/loans/${id}/return`, input);
  },
  review(equipmentId: string, input: ReviewEquipmentInput): Promise<{ equipo: unknown }> {
    return api.post<{ equipo: unknown }>(`/equipment/${equipmentId}/review`, input);
  },
};
