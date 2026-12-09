import type { ReactNode } from 'react';
import { labelForState, type BadgeTone } from '../lib/labels';

interface StatusBadgeProps {
  state: string;
  label?: string;
  tone?: BadgeTone;
  dot?: boolean;
}

export function StatusBadge({ state, label, tone, dot = true }: StatusBadgeProps): ReactNode {
  const resolved = labelForState(state);
  return (
    <span className={`badge badge--${tone ?? resolved.tone}`}>
      {dot ? <span className="badge__dot" aria-hidden="true" /> : null}
      {label ?? resolved.label}
    </span>
  );
}
