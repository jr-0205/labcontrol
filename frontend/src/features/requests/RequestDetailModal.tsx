import type { ReactNode } from 'react';
import { Modal } from '../../shared/components/Modal';
import { Button } from '../../shared/components/Button';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { formatDateTime } from '../../shared/lib/format';
import type { RequestDto } from './requests.api';

export function RequestDetailModal({
  request,
  onClose,
  footerExtra,
}: {
  request: RequestDto | null;
  onClose: () => void;
  footerExtra?: ReactNode;
}) {
  return (
    <Modal
      open={request !== null}
      onClose={onClose}
      title={request ? `Solicitud de ${request.alumno.nombre}` : 'Solicitud'}
      description={request ? `${request.grupo.nombre} · ${formatDateTime(request.fechaSolicitud)}` : undefined}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cerrar
          </Button>
          {footerExtra}
        </>
      }
    >
      {request ? (
        <div className="stack-sm">
          <dl className="detail-list">
            <div>
              <dt>Estado</dt>
              <dd>
                <StatusBadge state={request.estado} />
              </dd>
            </div>
            <div>
              <dt>Docente</dt>
              <dd>{request.docente.nombre}</dd>
            </div>
            <div>
              <dt>Devolución prevista</dt>
              <dd>{formatDateTime(request.fechaDevolucionPrevista)}</dd>
            </div>
            <div>
              <dt>Decidida</dt>
              <dd>{formatDateTime(request.decididoEn)}</dd>
            </div>
            <div className="detail-list__full">
              <dt>Motivo</dt>
              <dd>{request.motivo}</dd>
            </div>
            {request.observacionDecision ? (
              <div className="detail-list__full">
                <dt>Observación de la decisión</dt>
                <dd>{request.observacionDecision}</dd>
              </div>
            ) : null}
          </dl>

          <div>
            <h3 className="subsection-title">Equipos ({request.equipos.length})</h3>
            <ul className="equipment-list">
              {request.equipos.map((equipment) => (
                <li key={equipment.id} className="equipment-list__item">
                  <div>
                    <span className="code-chip">{equipment.codigoInventario}</span>
                    <strong>{equipment.nombre}</strong>
                  </div>
                  <StatusBadge state={equipment.estado} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
