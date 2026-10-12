const MADRID_TIME_ZONE = "Europe/Madrid";

export const MADRID_TIME_ZONE_NAME = MADRID_TIME_ZONE;

export function todayMadrid(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    timeZone: MADRID_TIME_ZONE,
    year: "numeric",
  }).formatToParts(date);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function formatMadridDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: MADRID_TIME_ZONE,
  }).format(new Date(`${date}T12:00:00Z`)).replace(",", "");
}

export function formatMadridDateTime(value: string | Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: MADRID_TIME_ZONE,
  }).format(typeof value === "string" ? new Date(value) : value);
}
