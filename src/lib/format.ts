export const CLOSING_TIME_ZONE = "Africa/Lome";

function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

export function formatDate(value: string | Date): string {
  return toDate(value).toLocaleDateString("fr-FR", {
    timeZone: CLOSING_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateTime(value: string | Date): string {
  return toDate(value).toLocaleString("fr-FR", {
    timeZone: CLOSING_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(value: string | Date): string {
  return toDate(value).toLocaleTimeString("fr-FR", {
    timeZone: CLOSING_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatMoney(value: string | number | null | undefined): string {
  const numeric = Number(value ?? 0);
  const absolute = Math.abs(numeric).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${numeric < 0 ? "-" : ""}${absolute} FCFA`;
}

export function dateInClosingTimeZone(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CLOSING_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") values[part.type] = part.value;
  }
  return `${values.year}-${values.month}-${values.day}`;
}

export function formatCalendarDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("fr-FR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
