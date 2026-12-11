import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  formatDateTime,
  formatRelative,
  fromDateTimeLocalValue,
  getDeadlineState,
  toDateTimeLocalValue,
} from './deadline'

// vite.config.js pins TZ to Asia/Kolkata (UTC+05:30) for the whole suite.
const HOUR = 60 * 60 * 1000

// 2026-03-10 23:00 IST — late evening, so "a few hours from now" crosses
// midnight in IST while still being the same day in UTC.
const NOW = new Date('2026-03-10T17:30:00.000Z')
const at = (offsetMs) => new Date(NOW.getTime() + offsetMs).toISOString()

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('test environment', () => {
  it('runs in IST', () => {
    expect(new Date().getTimezoneOffset()).toBe(-330)
  })
})

describe('getDeadlineState', () => {
  it('returns "none" without a valid deadline', () => {
    expect(getDeadlineState(undefined, 'Applied')).toBe('none')
    expect(getDeadlineState(null, 'Applied')).toBe('none')
    expect(getDeadlineState('not a date', 'Applied')).toBe('none')
  })

  it.each(['Applied', 'Assessment', 'Interview'])(
    'flags a past deadline as overdue for %s',
    (status) => {
      expect(getDeadlineState(at(-1 * HOUR), status)).toBe('overdue')
    },
  )

  it.each(['Offer', 'Rejected', 'Ghosted'])('never flags a past deadline for %s', (status) => {
    expect(getDeadlineState(at(-1 * HOUR), status)).toBe('none')
  })

  it('flags an active deadline within 48h as dueSoon, including the 48h boundary', () => {
    expect(getDeadlineState(at(1 * HOUR), 'Assessment')).toBe('dueSoon')
    expect(getDeadlineState(at(48 * HOUR), 'Assessment')).toBe('dueSoon')
  })

  it('treats a deadline just past 48h as upcoming', () => {
    expect(getDeadlineState(at(48 * HOUR + 60_000), 'Applied')).toBe('upcoming')
  })

  it('never flags terminal statuses as dueSoon', () => {
    expect(getDeadlineState(at(2 * HOUR), 'Offer')).toBe('upcoming')
  })

  it('is independent of the timezone the deadline string is written in', () => {
    // Same instant (1h ago) expressed in UTC and in IST.
    expect(getDeadlineState('2026-03-10T16:30:00Z', 'Applied')).toBe('overdue')
    expect(getDeadlineState('2026-03-10T22:00:00+05:30', 'Applied')).toBe('overdue')
    // 30 minutes ahead, written with an IST offset.
    expect(getDeadlineState('2026-03-10T23:30:00+05:30', 'Applied')).toBe('dueSoon')
  })
})

describe('formatRelative', () => {
  it('uses hours for deadlines later today', () => {
    expect(formatRelative(at(5 * HOUR))).toBe('in 5 hours')
  })

  it('uses days for older deadlines', () => {
    expect(formatRelative(at(-2 * 24 * HOUR))).toBe('2 days ago')
  })

  it('never says "in 60 minutes" or "in 24 hours" when rounding up', () => {
    const at = (ms) => formatRelative(new Date(NOW.getTime() + ms))
    expect(at(59 * 60e3 + 40e3)).toBe('in 1 hour')
    expect(at(-(59 * 60e3 + 40e3))).toBe('1 hour ago')
    // NOW is 23:00 IST, so 23h40m later is the next calendar day.
    expect(at(23 * 3600e3 + 40 * 60e3)).toBe('tomorrow')
  })

  it('says "now" for the current moment', () => {
    expect(formatRelative(at(10_000))).toBe('now')
  })

  it('returns an empty string for missing or invalid input', () => {
    expect(formatRelative(null)).toBe('')
    expect(formatRelative('garbage')).toBe('')
  })

  it('counts days by the local (IST) calendar, not 24h blocks', () => {
    // Now is Mar 10, 23:00 IST. +26h is Mar 12, 01:00 IST: two calendar days
    // away, even though it is only ~1.1 × 24h.
    expect(formatRelative(at(26 * HOUR))).toBe('in 2 days')
    // Mar 12, 00:00 IST (+25h) is also the day after tomorrow.
    expect(formatRelative('2026-03-11T18:30:00.000Z')).toBe('in 2 days')
    // Under 24h away, hours are more useful than "tomorrow".
    expect(formatRelative('2026-03-11T20:00:00+05:30')).toBe('in 21 hours')
  })

  it('says "tomorrow" / "yesterday" across midnight IST', () => {
    vi.setSystemTime(new Date('2026-03-10T20:00:00.000Z')) // Mar 11, 01:30 IST
    // Mar 12, 09:00 IST: 31.5h away, next calendar day.
    expect(formatRelative('2026-03-12T09:00:00+05:30')).toBe('tomorrow')
    // Mar 10, 00:30 IST: 25h ago, previous calendar day.
    expect(formatRelative('2026-03-10T00:30:00+05:30')).toBe('yesterday')
  })
})

describe('formatDateTime', () => {
  it('formats in the local timezone (IST), not UTC', () => {
    // 18:45 UTC on Mar 10 is 00:15 IST on Mar 11.
    const value = '2026-03-10T18:45:00.000Z'
    const ist = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(new Date(value))
    expect(formatDateTime(value)).toBe(ist)
  })

  it('returns an empty string for missing or invalid input', () => {
    expect(formatDateTime(undefined)).toBe('')
    expect(formatDateTime('nope')).toBe('')
  })
})

describe('datetime-local conversion', () => {
  it('renders a UTC instant as IST wall-clock time, crossing midnight', () => {
    expect(toDateTimeLocalValue('2026-03-10T18:45:00.000Z')).toBe('2026-03-11T00:15')
  })

  it('handles the half-hour offset', () => {
    expect(toDateTimeLocalValue('2026-03-10T00:00:00.000Z')).toBe('2026-03-10T05:30')
  })

  it('parses IST wall-clock time back to the correct UTC instant', () => {
    expect(fromDateTimeLocalValue('2026-03-11T00:15')).toBe('2026-03-10T18:45:00.000Z')
    expect(fromDateTimeLocalValue('2026-01-01T05:00')).toBe('2025-12-31T23:30:00.000Z')
  })

  it('round-trips without drifting', () => {
    const iso = '2026-07-04T09:05:00.000Z'
    expect(fromDateTimeLocalValue(toDateTimeLocalValue(iso))).toBe(iso)
  })

  it('returns empty values for empty or invalid input', () => {
    expect(toDateTimeLocalValue(null)).toBe('')
    expect(toDateTimeLocalValue('bad')).toBe('')
    expect(fromDateTimeLocalValue('')).toBeNull()
    expect(fromDateTimeLocalValue('2026-13-45T99:99')).toBeNull()
  })
})
