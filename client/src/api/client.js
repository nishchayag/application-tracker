const API_URL = import.meta.env.VITE_API_URL ?? '';

/**
 * Small fetch wrapper around the app-tracker API.
 *
 * - Prefixes requests with VITE_API_URL.
 * - Sends and parses JSON.
 * - On a non-2xx response, throws an Error carrying the server's error message
 *   (from the { error } body, falling back to the status text) with the HTTP
 *   status attached as `.status`.
 */
export async function apiFetch(path, options = {}) {
  const { body, headers, ...rest } = options;

  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && data.error) || res.statusText || 'Request failed';
    const error = new Error(message);
    error.status = res.status;
    error.details = data && typeof data === 'object' ? data.details : undefined;
    throw error;
  }

  return data;
}

export default apiFetch;
