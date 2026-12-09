export function Spinner({ label }: { label?: string }) {
  return (
    <span className="spinner" role="status" aria-live="polite">
      <span className="spinner__circle" aria-hidden="true" />
      {label ? <span className="spinner__label">{label}</span> : null}
    </span>
  );
}

export function FullScreenLoader({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="fullscreen-loader">
      <div className="fullscreen-loader__mark" aria-hidden="true">
        LC
      </div>
      <Spinner label={label} />
    </div>
  );
}

export function Skeleton({ width, height = 16 }: { width?: string; height?: number }) {
  return (
    <span
      className="skeleton"
      style={{ width: width ?? '100%', height }}
      aria-hidden="true"
    />
  );
}

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="skeleton-rows" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} height={44} />
      ))}
    </div>
  );
}
