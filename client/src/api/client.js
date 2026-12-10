// Base URL of the API, without a trailing slash. Empty in development, where
// the Vite dev server proxies /api to the local Express server.
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

/**
 * Small fetch wrapper around the app-tracker API.
 *
 * - Prefixes requests with VITE_API_URL.
 * - Sends JSON (Content-Type is only set when there is a body, so simple GETs
 *   don't trigger a CORS preflight) and parses JSON responses.
 * - On a non-2xx response, throws an Error carrying the server's error message
 *   (from the { error } body, falling back to the status text) with the HTTP
 *   status attached as `.status` and validation details as `.details`.
 * - On a network failure, throws an Error with a readable message and
 *   `.status = 0`.
 */
export async function apiFetch(path, options = {}) {
  const { body, headers, ...rest } = options
  const hasBody = body !== undefined

  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...rest,
      headers: {
        Accept: 'application/json',
        ...(hasBody && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: hasBody ? JSON.stringify(body) : undefined,
    })
  } catch {
    const error = new Error('Can’t reach the server. Check your connection and try again.')
    error.status = 0
    throw error
  }

  let data = null
  const text = await res.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && data.error) || res.statusText || 'Request failed'
    const error = new Error(message)
    error.status = res.status
    error.details = data && typeof data === 'object' ? data.details : undefined
    throw error
  }

  return data
}

export default apiFetch
