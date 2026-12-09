import { useEffect, useState } from 'react';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { Field } from '../../shared/components/Field';
import { Modal } from '../../shared/components/Modal';
import { useToast } from '../../shared/components/Toast';
import { requestsApi, type RequestDto } from '../requests/requests.api';

type Mode = 'authorize' | 'reject' | 'annul';

const COPY: Record<
  Mode,
  {
    title: string;
    description: string;
    label: string;
    placeholder: string;
    required: boolean;
    requiredError: string;
    warning?: string;
  }
> = {
  authorize: {
    title: 'Autorizar solicitud',
    description: 'El alumno podrá recoger los equipos en el laboratorio.',
    label: 'Observación (opcional)',
    placeholder: 'Ej. Retirar antes del viernes.',
    required: false,
    requiredError: '',
  },
  reject: {
    title: 'Rechazar solicitud',
    description: 'Explica el motivo del rechazo. El alumno verá esta observación.',
    label: 'Observación',
    placeholder: 'Ej. El laboratorio estará cerrado en esa fecha.',
    required: true,
    requiredError: 'La observación es obligatoria.',
  },
  annul: {
    title: 'Anular solicitud autorizada',
    description: 'La solicitud no podrá entregarse. Indica el motivo de la anulación.',
    label: 'Motivo',
    placeholder: 'Ej. El equipo sufrió una avería.',
    required: true,
    requiredError: 'El motivo es obligatorio.',
    warning: 'Esta acción es definitiva y queda registrada en el historial.',
  },
};

export function DecisionDialog({
  open,
  mode,
  request,
  onClose,
  onDone,
}: {
  open: boolean;
  mode: Mode;
  request: RequestDto | null;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const toast = useToast();
  const [observation, setObservation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setObservation('');
      setError(null);
    }
  }, [open, mode, request?.id]);

  const copy = COPY[mode];

  const close = () => {
    if (submitting) return;
    onClose();
  };

  const submit = async () => {
    if (!request) return;
    if (copy.required && observation.trim().length === 0) {
      setError(copy.requiredError);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'authorize') {
        await requestsApi.authorize(request.id, observation.trim() ? { observacion: observation.trim() } : {});
        toast.success('Solicitud autorizada.');
        onDone('La solicitud quedó autorizada.');
      } else if (mode === 'reject') {
        await requestsApi.reject(request.id, { observacion: observation.trim() });
        toast.success('Solicitud rechazada.');
        onDone('La solicitud quedó rechazada.');
      } else {
        await requestsApi.annul(request.id, { motivo: observation.trim() });
        toast.success('Solicitud anulada.');
        onDone('La solicitud quedó anulada.');
      }
      onClose();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo completar la acción.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={copy.title}
      description={request ? `${request.alumno.nombre} · ${request.grupo.nombre}` : copy.description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            variant={mode === 'authorize' ? 'primary' : 'danger'}
            onClick={submit}
            loading={submitting}
          >
            {mode === 'authorize' ? 'Autorizar' : mode === 'reject' ? 'Rechazar' : 'Anular'}
          </Button>
        </>
      }
    >
      <div className="form">
        {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
        {copy.warning ? <AlertMessage tone="warning">{copy.warning}</AlertMessage> : null}
        {request ? (
          <div className="decision-summary">
            <span className="muted">Motivo declarado por el alumno</span>
            <p>{request.motivo}</p>
            <span className="muted">{request.equipos.length} equipo(s) solicitados</span>
          </div>
        ) : null}
        <Field label={copy.label} htmlFor="decision-observation" required={copy.required}>
          <textarea
            id="decision-observation"
            className="textarea"
            rows={4}
            placeholder={copy.placeholder}
            value={observation}
            onChange={(event) => setObservation(event.target.value)}
          />
        </Field>
      </div>
    </Modal>
  );
}
