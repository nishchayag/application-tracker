import { apiFetch } from './client'

const BASE = '/api/applications'

/**
 * Builds a query string from the given params, skipping empty values.
 */
function toQuery(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, value)
    }
  }
  const str = search.toString()
  return str ? `?${str}` : ''
}

/** List applications, optionally filtered/sorted via { status, q, sort }. */
export function list(params) {
  return apiFetch(`${BASE}${toQuery(params)}`)
}

/** Fetch a single application by id. */
export function get(id) {
  return apiFetch(`${BASE}/${id}`)
}

/** Create a new application. */
export function create(data) {
  return apiFetch(BASE, { method: 'POST', body: data })
}

/** Partially update an application. */
export function update(id, data) {
  return apiFetch(`${BASE}/${id}`, { method: 'PATCH', body: data })
}

/** Delete an application (resolves to null on 204). */
export function remove(id) {
  return apiFetch(`${BASE}/${id}`, { method: 'DELETE' })
}

/** Fetch aggregate stats. */
export function stats() {
  return apiFetch(`${BASE}/stats`)
}

export default { list, get, create, update, remove, stats }
