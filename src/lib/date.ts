// Small date helpers for displaying and grouping due dates.

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function isSameDay(a: Date, b: Date): boolean {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

// Days from today (today = 0, yesterday = -1, tomorrow = 1).
export function daysFromToday(iso: string): number {
  const due = startOfDay(new Date(iso));
  const today = startOfDay(new Date());
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}

export function isOverdue(iso: string | null, completed: boolean): boolean {
  if (!iso || completed) return false;
  return new Date(iso).getTime() < Date.now();
}

// Friendly relative label, e.g. "Today", "Tomorrow", "Mon", "Jun 24".
export function formatDue(iso: string): string {
  const date = new Date(iso);
  const diff = daysFromToday(iso);
  const hasTime = date.getHours() !== 0 || date.getMinutes() !== 0;
  const time = hasTime
    ? " · " +
      date.toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

  let day: string;
  if (diff === 0) day = "Today";
  else if (diff === 1) day = "Tomorrow";
  else if (diff === -1) day = "Yesterday";
  else if (diff > 1 && diff < 7)
    day = date.toLocaleDateString(undefined, { weekday: "long" });
  else
    day = date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year:
        date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
    });

  return day + time;
}

// Convert an ISO string into the value a datetime-local input expects.
export function toInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

// Convert a datetime-local input value back into an ISO string (or null).
export function fromInputValue(value: string): string | null {
  if (!value) return null;
  return new Date(value).toISOString();
}
