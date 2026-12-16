import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({
  icon = "bi-inbox",
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="text-center py-5 px-3">
      <div className="empty-icon mb-3">
        <i className={`bi ${icon}`} aria-hidden="true" />
      </div>
      <h6 className="fw-semibold mb-1">{title}</h6>
      {description ? <p className="text-muted small mb-3">{description}</p> : null}
      {action}
    </div>
  );
}
