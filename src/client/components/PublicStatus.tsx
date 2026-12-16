interface PublicLoadingProps {
  label?: string;
}

export function PublicLoading({ label = "Memuat portofolio..." }: PublicLoadingProps) {
  return (
    <div className="public-status-page">
      <div className="text-center">
        <div className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
        <div className="text-secondary">{label}</div>
      </div>
    </div>
  );
}

interface PublicErrorProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function PublicError({
  title = "Portofolio tidak ditemukan",
  message,
  onRetry,
}: PublicErrorProps) {
  return (
    <div className="public-status-page">
      <div className="card border-0 shadow-sm public-status-card">
        <div className="card-body p-4 p-md-5 text-center">
          <div className="public-status-code mb-2">404</div>
          <h1 className="h4 fw-bold mb-2">{title}</h1>
          <p className="text-secondary mb-4">{message}</p>
          {onRetry ? (
            <button type="button" className="btn btn-outline-primary" onClick={onRetry}>
              <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" /> Coba Lagi
            </button>
          ) : null}
          <div className="small text-muted mt-4">MyDevSpace</div>
        </div>
      </div>
    </div>
  );
}
