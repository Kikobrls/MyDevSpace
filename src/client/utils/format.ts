export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const source = value.length === 10 ? `${value}T00:00:00` : value;
  const date = new Date(source);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatRange(
  start: string | null | undefined,
  end: string | null | undefined,
  present = "Sekarang",
): string {
  if (!start && !end) return "—";
  if (start && !end) return `${formatDate(start)} – ${present}`;
  if (!start && end) return formatDate(end);
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export function initials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/).slice(0, 2);
  return parts.map((part) => part.charAt(0).toUpperCase()).join("");
}

export function toNullable(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function toNumberOrNull(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function dateInputValue(value: string | null | undefined): string {
  if (!value) return "";
  return value.slice(0, 10);
}

export function statusVariant(status: string): string {
  switch (status) {
    case "In Progress":
    case "On Going":
      return "primary";
    case "Completed":
    case "Graduated":
    case "Done":
      return "success";
    case "On Hold":
    case "Paused":
      return "warning";
    case "Cancelled":
    case "Dropped Out":
    case "Archived":
      return "dark";
    default:
      return "secondary";
  }
}

export function levelVariant(level: string | null | undefined): string {
  switch (level) {
    case "Expert":
    case "Advanced":
      return "success";
    case "Intermediate":
      return "primary";
    case "Basic":
      return "info";
    case "Beginner":
      return "secondary";
    default:
      return "secondary";
  }
}

export function priorityVariant(priority: string): string {
  switch (priority) {
    case "High":
      return "danger";
    case "Medium":
      return "warning";
    default:
      return "secondary";
  }
}

export function skillLevelOrder(level: string): number {
  const order = ["Beginner", "Basic", "Intermediate", "Advanced", "Expert"];
  const index = order.indexOf(level);
  return index === -1 ? 0 : index;
}
