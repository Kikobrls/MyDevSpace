export function Loading({ label = "Memuat data..." }: { label?: string }) {
  return (
    <div className="d-flex align-items-center gap-2 text-muted py-4">
      <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function FullPageLoading() {
  return (
    <div className="d-flex justify-content-center align-items-center vh-100">
      <div className="text-center">
        <div className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
        <div className="text-muted">Memuat...</div>
      </div>
    </div>
  );
}
