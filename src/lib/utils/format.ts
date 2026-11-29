const TIME_ZONE = "Asia/Kuala_Lumpur";

const DATE = new Intl.DateTimeFormat("ms-MY", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });
const DATE_TIME = new Intl.DateTimeFormat("ms-MY", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

/** "4 Feb 2026" from an ISO date or date-time. */
export function formatTarikh(iso: string): string {
  return DATE.format(new Date(iso));
}

/** "4 Feb, 06:20 PTG" from an ISO date-time. */
export function formatMasa(iso: string): string {
  return DATE_TIME.format(new Date(iso));
}

/** Today's date as YYYY-MM-DD in Malaysia time, for comparing with sheet dates. */
export function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}
