export function TableSkeleton({ rows }: { rows: number }) {
  return (
    <div className="skeleton" role="status" aria-label="Loading" data-testid="loading">
      {Array.from({ length: rows }, (_, index) => (
        <div className="skeleton__row" key={index} />
      ))}
    </div>
  );
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="alert alert--block" role="alert">
      <span>{message}</span>
      <button type="button" className="button button--small" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
