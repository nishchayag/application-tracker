import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from './client'

const jsonResponse = (status, body) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status })

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiFetch', () => {
  it('sends no Content-Type on a body-less GET (avoids a CORS preflight)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, []))
    vi.stubGlobal('fetch', fetchMock)

    await apiFetch('/api/applications')

    const [, init] = fetchMock.mock.calls[0]
    expect(init.headers['Content-Type']).toBeUndefined()
  })

  it('serialises a JSON body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(201, { _id: '1' }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiFetch('/x', { method: 'POST', body: { a: 1 } })).resolves.toEqual({ _id: '1' })
    const [, init] = fetchMock.mock.calls[0]
    expect(init.headers['Content-Type']).toBe('application/json')
    expect(init.body).toBe('{"a":1}')
  })

  it('throws the server error message, status and details', async () => {
    const details = [{ field: 'company', message: 'Required' }]
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse(400, { error: 'Validation failed', details })),
    )

    await expect(apiFetch('/x')).rejects.toMatchObject({
      message: 'Validation failed',
      status: 400,
      details,
    })
  })

  it('resolves to null on 204 No Content', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
    await expect(apiFetch('/x', { method: 'DELETE' })).resolves.toBeNull()
  })

  it('turns a network failure into a readable error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(apiFetch('/x')).rejects.toMatchObject({
      message: expect.stringMatching(/can’t reach the server/i),
      status: 0,
    })
  })
})
