// Relative and absolute NZ time formatting for dashboards ("5 min ago", "01/12/2026 10:24").

export function timeAgo(iso: string, now = Date.now()) {
  const mins = Math.floor((now - Date.parse(iso)) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

export function nzDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-NZ", { dateStyle: "short", timeStyle: "short", timeZone: "Pacific/Auckland" }).format(new Date(iso));
}
