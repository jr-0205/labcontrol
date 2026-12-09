import { useEffect, useState } from 'react';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { Field } from '../../shared/components/Field';
import { Modal } from '../../shared/components/Modal';
import { useToast } from '../../shared/components/Toast';
import { loansApi } from './loans.api';
import type { Equipment } from '../catalog/catalog.api';

export function ReviewModal({
  equipment,
  onClose,
  onDone,
}: {
  equipment: Equipment | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [decision, setDecision] = useState<'DISPONIBLE' | 'BAJA'>('DISPONIBLE');
  const [observation, setObservation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmLow, setConfirmLow] = useState(false);

  useEffect(() => {
    if (equipment) {
      setDecision('DISPONIBLE');
      setObservation('');
      setError(null);
      setConfirmLow(false);
    }
  }, [equipment]);

  const perform = async () => {
    if (!equipment) return;
    if (observation.trim().length === 0) {
      setError('La observación es obligatoria para resolver la revisión.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await loansApi.review(equipment.id, {
        decision,
        observacion: observation.trim(),
      });
      toast.success(
        decision === 'DISPONIBLE'
          ? 'El equipo vuelve a estar disponible.'
          : 'El equipo se dio de baja.'
      );
      setConfirmLow(false);
      onDone();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo resolver la revisión.');
    } finally {
      setSubmitting(false);
    }
  };

  const submit = () => {
    if (observation.trim().length === 0) {
      setError('La observación es obligatoria para resolver la revisión.');
      return;
    }
    if (decision === 'BAJA') {
      setConfirmLow(true);
      return;
    }
    void perform();
  };

  return (
    <>
      <Modal
        open={equipment !== null}
        onClose={submitting ? () => undefined : onClose}
        title="Resolver revisión de equipo"
        description={equipment ? `${equipment.nombre} · ${equipment.codigoInventario}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button
              variant={decision === 'BAJA' ? 'danger' : 'primary'}
              onClick={submit}
              loading={submitting}
            >
              Guardar decisión
            </Button>
          </>
        }
      >
        <div className="form">
          {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}
          <div className="segmented segmented--wide" role="group" aria-label="Decisión de revisión">
            <button
              type="button"
              className={`segmented__option${decision === 'DISPONIBLE' ? ' is-active' : ''}`}
              onClick={() => setDecision('DISPONIBLE')}
            >
              Volver a disponible
            </button>
            <button
              type="button"
              className={`segmented__option${decision === 'BAJA' ? ' is-active is-danger' : ''}`}
              onClick={() => setDecision('BAJA')}
            >
              Dar de baja
            </button>
          </div>
          <Field
            label="Observación"
            htmlFor="review-observation"
            required
            hint="Queda en el historial del equipo."
          >
            <textarea
              id="review-observation"
              className="textarea"
              rows={3}
              value={observation}
              onChange={(event) => {
                setObservation(event.target.value);
                setError(null);
              }}
              placeholder="Ej. Se reemplazó el cable y funciona correctamente."
            />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmLow}
        title="Dar de baja el equipo"
        description="El equipo quedará inactivo y no podrá prestarse. Esta acción pide confirmación explícita. ¿Deseas continuar?"
        confirmLabel="Sí, dar de baja"
        tone="danger"
        loading={submitting}
        onConfirm={() => void perform()}
        onClose={() => (submitting ? undefined : setConfirmLow(false))}
      />
    </>
  );
}
