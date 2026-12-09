import type { ReactNode } from 'react';

type Tone = 'info' | 'success' | 'warning' | 'error';

interface AlertMessageProps {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  onDismiss?: () => void;
  action?: ReactNode;
}

const ICON: Record<Tone, string> = {
  info: 'i',
  success: '✓',
  warning: '!',
  error: '!',
};

export function AlertMessage({
  tone = 'info',
  title,
  children,
  onDismiss,
  action,
}: AlertMessageProps) {
  return (
    <div className={`alert alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span className="alert__icon" aria-hidden="true">
        {ICON[tone]}
      </span>
      <div className="alert__content">
        {title ? <strong className="alert__title">{title}</strong> : null}
        {children ? <div className="alert__body">{children}</div> : null}
        {action ? <div className="alert__action">{action}</div> : null}
      </div>
      {onDismiss ? (
        <button type="button" className="alert__close" onClick={onDismiss} aria-label="Cerrar aviso">
          ×
        </button>
      ) : null}
    </div>
  );
}
