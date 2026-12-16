import { levelVariant, priorityVariant, statusVariant } from "../utils/format";

export function Badge({ label, variant }: { label: string; variant: string }) {
  return <span className={`badge rounded-pill text-bg-${variant}`}>{label}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge label={status} variant={statusVariant(status)} />;
}

export function PriorityBadge({ priority }: { priority: string }) {
  return <Badge label={priority} variant={priorityVariant(priority)} />;
}

export function LevelBadge({ level }: { level: string }) {
  return <Badge label={level} variant={levelVariant(level)} />;
}
