// Statuses for which a deadline is actionable. Mirrors the server's
// ACTIVE_STATUSES; terminal statuses (Offer/Rejected/Ghosted) are never
// flagged overdue or due-soon.
const ACTIVE_STATUSES = ['Applied', 'Assessment', 'Interview']

const DUE_SOON_MS = 48 * 60 * 60 * 1000

/**
 * Classifies a deadline relative to now and the application's status.
 *
 * Returns:
 *   "none"     — no deadline, or a past deadline on a terminal status
 *   "overdue"  — active status, deadline already passed
 *   "dueSoon"  — active status, deadline within the next 48h
 *   "upcoming" — a future deadline not within the due-soon window
 */
export function getDeadlineState(deadline, status) {
  if (!deadline) return 'none'

  const time = new Date(deadline).getTime()
  if (Number.isNaN(time)) return 'none'

  const now = Date.now()
  const isActive = ACTIVE_STATUSES.includes(status)

  if (time < now) {
    return isActive ? 'overdue' : 'none'
  }

  if (isActive && time <= now + DUE_SOON_MS) {
    return 'dueSoon'
  }

  return 'upcoming'
}

/**
 * Absolute date+time formatted in the user's local timezone.
 */
export function formatDateTime(date) {
  if (!date) return ''
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d)
}

const RELATIVE_UNITS = [
  ['year', 365 * 24 * 60 * 60 * 1000],
  ['month', 30 * 24 * 60 * 60 * 1000],
  ['week', 7 * 24 * 60 * 60 * 1000],
  ['day', 24 * 60 * 60 * 1000],
  ['hour', 60 * 60 * 1000],
  ['minute', 60 * 1000],
]

/**
 * Human relative time, e.g. "in 5h" style — "in 5 hours" / "2 days ago",
 * choosing the largest sensible unit. Uses Intl.RelativeTimeFormat so it is
 * localized automatically.
 */
export function formatRelative(date) {
  if (!date) return ''
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return ''

  const diff = d.getTime() - Date.now()
  const abs = Math.abs(diff)
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

  for (const [unit, ms] of RELATIVE_UNITS) {
    if (abs >= ms || unit === 'minute') {
      const value = Math.round(diff / ms)
      return rtf.format(value, unit)
    }
  }
  return rtf.format(0, 'minute')
}

const pad = (n) => String(n).padStart(2, '0')

/**
 * Converts a stored deadline (ISO string / Date) into the value a
 * <input type="datetime-local"> expects, "YYYY-MM-DDTHH:mm", expressed in the
 * user's local timezone. toISOString() can't be used here: it is always UTC.
 */
export function toDateTimeLocalValue(date) {
  if (!date) return ''
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}`
  )
}

/**
 * Converts a datetime-local value (local wall-clock time, no offset) into an
 * absolute ISO-8601 UTC string for the API, or null when empty/invalid.
 * Date-time strings without an offset are parsed as local time per the spec.
 */
export function fromDateTimeLocalValue(value) {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString()
}
