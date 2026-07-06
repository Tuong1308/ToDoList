// Conditionally join class names, like a hand-rolled "clsx" without adding a dependency.
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}

/**
 * Today's date as a "YYYY-MM-DD" string in the local timezone — matches
 * what a native <input type="date"> expects and what the backend stores.
 */
export function todayDateInputValue(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Number of calendar days between today and a "YYYY-MM-DD" date
 * (negative if the date is in the past).
 */
export function daysUntil(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const target = new Date(y, m - 1, d);
  const [ty, tm, td] = todayDateInputValue().split("-").map(Number);
  const start = new Date(ty, tm - 1, td);
  return Math.round((target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Relative due-date label for the task list pill, e.g. "Due in 3d",
 * "Due today", "Overdue" — matches the reference design's "Due in Xd" style.
 */
export function formatDueLabel(dateStr: string | undefined | null): string {
  if (!dateStr) return "No due date";
  const days = daysUntil(dateStr);
  if (Number.isNaN(days)) return "—";
  if (days < 0) return "Overdue";
  if (days === 0) return "Due today";
  return `Due in ${days}d`;
}

/**
 * Whether a "YYYY-MM-DD" deadline has already passed (strictly before today).
 * A missing/malformed deadline is never treated as overdue.
 */
export function isOverdue(dateStr: string | undefined | null): boolean {
  if (!dateStr) return false;
  return dateStr < todayDateInputValue();
}