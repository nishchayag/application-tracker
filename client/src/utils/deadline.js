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

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

// Coarse units, used once a date is at least a week away.
const LONG_UNITS = [
  ['year', 365 * DAY],
  ['month', 30 * DAY],
  ['week', 7 * DAY],
]

const startOfLocalDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/**
 * Human relative time, e.g. "in 5 hours", "tomorrow", "2 days ago", using
 * Intl.RelativeTimeFormat so it is localized automatically.
 *
 * - Under a minute: "now". Under a day: minutes / hours.
 * - Under a week: whole *calendar* days in the user's timezone, so at 23:00 a
 *   deadline at 01:00 the day after tomorrow reads "in 2 days", not "tomorrow"
 *   (which 24h-block arithmetic would give).
 * - Beyond that: weeks, months, years.
 */
export function formatRelative(date) {
  if (!date) return ''
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return ''

  const now = new Date()
  const diff = d.getTime() - now.getTime()
  const abs = Math.abs(diff)
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

  if (abs < MINUTE) return rtf.format(0, 'second')
  // Pick the unit from the *rounded* value, so 59m40s reads "in 1 hour"
  // rather than "in 60 minutes", and 23h40m moves on to calendar days.
  const minutes = Math.round(diff / MINUTE)
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute')
  const hours = Math.round(diff / HOUR)
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour')

  if (abs < 7 * DAY) {
    // Math.round absorbs the ±1h a DST transition adds to a calendar day.
    const days = Math.round((startOfLocalDay(d) - startOfLocalDay(now)) / DAY)
    return rtf.format(days, 'day')
  }

  const [unit, ms] = LONG_UNITS.find(([, size]) => abs >= size)
  return rtf.format(Math.round(diff / ms), unit)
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
