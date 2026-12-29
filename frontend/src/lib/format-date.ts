const DATE_OPTS: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "short",
  year: "numeric",
}

const TIME_OPTS: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
}

const ISO_DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

/** `20 Dec 2026, 14:05`: hours + minutes only, no seconds. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const date = d.toLocaleDateString("en-GB", DATE_OPTS)
  const time = d.toLocaleTimeString("en-GB", TIME_OPTS)
  return `${date}, ${time}`
}

/**
 * Date-only fields (deadline, due_date) carry no time: show date only.
 * PG may serialize a date column as a full ISO timestamp; take the
 * calendar date as-is (never shift it by timezone) and never render raw ISO.
 */
export function formatDateOnly(iso: string | null | undefined): string {
  if (!iso) return ""
  const datePart = ISO_DATE_ONLY.test(iso) ? iso : iso.slice(0, 10)
  const [y, m, d] = datePart.split("-").map(Number)
  if (!y || !m || !d) return ""
  const local = new Date(y, m - 1, d)
  return local.toLocaleDateString("en-GB", DATE_OPTS)
}
