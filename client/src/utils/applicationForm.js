import { SOURCES, STATUSES } from '../constants/applications'
import { fromDateTimeLocalValue, toDateTimeLocalValue } from './deadline'

// Mirrors the limits in server/src/validation/application.js.
export const LIMITS = { company: 100, role: 100, notes: 1000 }

export const EMPTY_FORM = {
  company: '',
  role: '',
  source: 'Other',
  status: 'Applied',
  deadline: '',
  link: '',
  notes: '',
}

const FIELDS = Object.keys(EMPTY_FORM)

/** Turns an application from the API into controlled-input form values. */
export function toFormValues(application) {
  if (!application) return { ...EMPTY_FORM }
  return {
    company: application.company ?? '',
    role: application.role ?? '',
    source: application.source ?? EMPTY_FORM.source,
    status: application.status ?? EMPTY_FORM.status,
    deadline: toDateTimeLocalValue(application.deadline),
    link: application.link ?? '',
    notes: application.notes ?? '',
  }
}

function isHttpUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function requiredText(value, label, max) {
  const trimmed = value.trim()
  if (!trimmed) return `${label} is required`
  if (trimmed.length > max) return `${label} must be at most ${max} characters`
  return undefined
}

/**
 * Client-side validation mirroring the server's zod schema. Returns an object
 * of { field: message } for invalid fields (empty when the form is valid).
 */
export function validateApplication(values) {
  const errors = {
    company: requiredText(values.company, 'Company', LIMITS.company),
    role: requiredText(values.role, 'Role', LIMITS.role),
  }

  if (!SOURCES.includes(values.source)) errors.source = 'Choose a source from the list'
  if (!STATUSES.includes(values.status)) errors.status = 'Choose a status from the list'

  if (values.deadline && !fromDateTimeLocalValue(values.deadline)) {
    errors.deadline = 'Enter a valid date and time'
  }

  const link = values.link.trim()
  if (link && !isHttpUrl(link)) {
    errors.link = 'Enter a full URL starting with http:// or https://'
  }

  if (values.notes.trim().length > LIMITS.notes) {
    errors.notes = `Notes must be at most ${LIMITS.notes} characters`
  }

  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message))
}

/**
 * Normalises form values into the API's shape. Optional fields left empty
 * become null; the deadline becomes an absolute UTC ISO string.
 */
function normalise(values) {
  return {
    company: values.company.trim(),
    role: values.role.trim(),
    source: values.source,
    status: values.status,
    deadline: fromDateTimeLocalValue(values.deadline),
    link: values.link.trim() || null,
    notes: values.notes.trim() || null,
  }
}

/** POST body: empty optional fields are simply omitted. */
export function buildCreatePayload(values) {
  return Object.fromEntries(Object.entries(normalise(values)).filter(([, v]) => v !== null))
}

/**
 * PATCH body: only the fields that changed. A cleared optional field is sent
 * as null, which the server treats as "remove this value". An empty object
 * means nothing changed.
 */
export function buildUpdatePayload(values, original) {
  const next = normalise(values)
  const prev = normalise(toFormValues(original))
  return Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== prev[key]))
}

/**
 * Maps the server's validation `details` ([{ field, message }]) onto form
 * fields. Details for fields the form doesn't have are ignored.
 */
export function mapServerErrors(details) {
  if (!Array.isArray(details)) return {}
  const errors = {}
  for (const { field, message } of details) {
    if (FIELDS.includes(field) && !errors[field]) errors[field] = message
  }
  return errors
}
