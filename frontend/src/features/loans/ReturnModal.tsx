import { useEffect, useState } from 'react';
import type { ReturnLoanInput } from '@labcontrol/contracts';
import { isApiError } from '../../shared/api/http-client';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { Field } from '../../shared/components/Field';
import { Modal } from '../../shared/components/Modal';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { useToast } from '../../shared/components/Toast';
import { formatDateTime } from '../../shared/lib/format';
import { loansApi, type LoanDto } from './loans.api';

type ItemState = { estado: 'CONFORME' | 'DANADO'; observacion: string };

export function ReturnModal({
  loan,
  onClose,
  onDone,
}: {
  loan: LoanDto | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [items, setItems] = useState<Record<string, ItemState>>({});
  const [observation, setObservation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDamage, setConfirmDamage] = useState(false);

  useEffect(() => {
    if (!loan) return;
    const initial: Record<string, ItemState> = {};
    for (const equipment of loan.equipos) {
      initial[equipment.id] = { estado: 'CONFORME', observacion: '' };
    }
    setItems(initial);
    setObservation('');
    setError(null);
    setConfirmDamage(false);
  }, [loan]);

  const setItem = (id: string, patch: Partial<ItemState>) => {
    setItems((current) => {
      const existing = current[id] ?? { estado: 'CONFORME', observacion: '' };
      return { ...current, [id]: { ...existing, ...patch } };
    });
    setError(null);
  };

  const damaged = Object.values(items).some((item) => item.estado === 'DANADO');

  const validate = (): string | null => {
    if (Object.values(items).some((item) => item.estado === 'DANADO' && item.observacion.trim().length === 0)) {
      return 'Cada equipo dañado requiere una observación.';
    }
    if (loan?.atrasado && observation.trim().length === 0) {
      return 'El préstamo está atrasado: registra una observación general.';
    }
    return null;
  };

  const perform = async () => {
    if (!loan) return;
    const payloadItems = loan.equipos.map((equipment) => {
      const item = items[equipment.id] ?? { estado: 'CONFORME' as const, observacion: '' };
      return {
        equipoId: equipment.id,
        estadoDevolucion: item.estado,
        ...(item.observacion.trim() ? { observacion: item.observacion.trim() } : {}),
      };
    });

    const payload: ReturnLoanInput = {
      items: payloadItems,
      ...(observation.trim() ? { observacion: observation.trim() } : {}),
    };

    setSubmitting(true);
    setError(null);
    try {
      await loansApi.returnLoan(loan.id, payload);
      toast.success('Devolución registrada correctamente.');
      setConfirmDamage(false);
      onDone();
    } catch (caught) {
      setError(isApiError(caught) ? caught.message : 'No se pudo registrar la devolución.');
    } finally {
      setSubmitting(false);
    }
  };

  const submit = () => {
    const validation = validate();
    if (validation) {
      setError(validation);
      return;
    }
    if (damaged) {
      setConfirmDamage(true);
      return;
    }
    void perform();
  };

  return (
    <>
      <Modal
        open={loan !== null}
        onClose={submitting ? () => undefined : onClose}
        title="Registrar devolución"
        description={
          loan
            ? `${loan.solicitud.alumno.nombre} · ${loan.solicitud.grupo.nombre} · entrega ${formatDateTime(loan.fechaEntrega)}`
            : undefined
        }
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button variant={damaged ? 'danger' : 'primary'} onClick={submit} loading={submitting}>
              Confirmar devolución
            </Button>
          </>
        }
      >
        <div className="form">
          {loan?.atrasado ? (
            <AlertMessage tone="warning" title="Préstamo atrasado">
              La devolución está fuera del plazo previsto ({formatDateTime(loan.solicitud.fechaDevolucionPrevista)}).
              Registra una observación general.
            </AlertMessage>
          ) : null}
          {error ? <AlertMessage tone="error">{error}</AlertMessage> : null}

          <div className="return-list">
            {loan?.equipos.map((equipment) => {
              const item = items[equipment.id] ?? { estado: 'CONFORME', observacion: '' };
              return (
                <div key={equipment.id} className={`return-item${item.estado === 'DANADO' ? ' is-damaged' : ''}`}>
                  <div className="return-item__head">
                    <div>
                      <span className="code-chip">{equipment.codigoInventario}</span>
                      <strong>{equipment.nombre}</strong>
                    </div>
                    <StatusBadge
                      state={item.estado === 'DANADO' ? 'DANADO' : 'CONFORME'}
                      label={item.estado === 'DANADO' ? 'Dañado' : 'Conforme'}
                      tone={item.estado === 'DANADO' ? 'danger' : 'success'}
                    />
                  </div>
                  <div className="segmented" role="group" aria-label={`Estado de ${equipment.nombre}`}>
                    <button
                      type="button"
                      className={`segmented__option${item.estado === 'CONFORME' ? ' is-active' : ''}`}
                      onClick={() => setItem(equipment.id, { estado: 'CONFORME' })}
                    >
                      Conforme
                    </button>
                    <button
                      type="button"
                      className={`segmented__option${item.estado === 'DANADO' ? ' is-active is-danger' : ''}`}
                      onClick={() => setItem(equipment.id, { estado: 'DANADO' })}
                    >
                      Dañado
                    </button>
                  </div>
                  {item.estado === 'DANADO' ? (
                    <Field
                      label="Observación del daño"
                      htmlFor={`damage-${equipment.id}`}
                      required
                    >
                      <textarea
                        id={`damage-${equipment.id}`}
                        className="textarea"
                        rows={2}
                        value={item.observacion}
                        onChange={(event) => setItem(equipment.id, { observacion: event.target.value })}
                        placeholder="Describe el daño encontrado."
                      />
                    </Field>
                  ) : null}
                </div>
              );
            })}
          </div>

          <Field
            label="Observación general"
            htmlFor="return-observation"
            required={loan?.atrasado}
            hint="Opcional, salvo en devoluciones atrasadas."
          >
            <textarea
              id="return-observation"
              className="textarea"
              rows={2}
              value={observation}
              onChange={(event) => {
                setObservation(event.target.value);
                setError(null);
              }}
              placeholder="Ej. Se devolvió un día después por cierre del laboratorio."
            />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDamage}
        title="Confirmar devolución con daño"
        description="Marcaste al menos un equipo como dañado. El equipo pasará a revisión y el préstamo se cerrará con daño. ¿Deseas continuar?"
        confirmLabel="Sí, registrar daño"
        tone="danger"
        loading={submitting}
        onConfirm={() => void perform()}
        onClose={() => (submitting ? undefined : setConfirmDamage(false))}
      />
    </>
  );
}
