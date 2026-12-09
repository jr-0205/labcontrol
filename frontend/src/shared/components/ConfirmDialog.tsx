import type { ReactNode } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';

type Tone = 'default' | 'danger' | 'warning' | 'success';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: Tone;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

const CONFIRM_VARIANT: Record<Tone, 'primary' | 'danger' | 'success'> = {
  default: 'primary',
  danger: 'danger',
  warning: 'danger',
  success: 'success',
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'default',
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => undefined : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={CONFIRM_VARIANT[tone]} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className={`confirm confirm--${tone}`}>
        <div className="confirm__icon" aria-hidden="true">
          {tone === 'danger' || tone === 'warning' ? '!' : '✓'}
        </div>
        <div className="confirm__text">{description}</div>
      </div>
    </Modal>
  );
}
