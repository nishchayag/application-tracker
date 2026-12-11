import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '../api/applications'

const DEFAULT_FILTERS = { status: '', q: '', sort: '-createdAt' }

/**
 * Debounces a changing value by `delay` ms.
 */
function useDebouncedValue(value, delay) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

/**
 * Owns the applications list + stats, loading/error state, and the current
 * filters. The search term (`q`) is debounced before it hits the API so typing
 * stays responsive. Mutations refresh both list and stats and re-throw on
 * failure so callers can surface field-level errors.
 */
export function useApplications() {
  const [applications, setApplications] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filters, setFilters] = useState(DEFAULT_FILTERS)

  // Trimmed so typing a trailing space doesn't trigger another request.
  const debouncedQ = useDebouncedValue(filters.q, 300).trim()

  // Guards against out-of-order responses clobbering newer ones.
  const requestId = useRef(0)

  const load = useCallback(async ({ status, q, sort }) => {
    const current = ++requestId.current
    setLoading(true)
    setError(null)
    try {
      const [listData, statsData] = await Promise.all([api.list({ status, q, sort }), api.stats()])
      if (current === requestId.current) {
        setApplications(listData)
        setStats(statsData)
      }
    } catch (err) {
      if (current === requestId.current) {
        setError(err)
      }
    } finally {
      if (current === requestId.current) {
        setLoading(false)
      }
    }
  }, [])

  // The filters currently in effect. refresh() reads this ref instead of
  // closing over the filters, so a save that finishes *after* the user has
  // changed a filter refetches with the new filters, not the old ones.
  const activeQuery = useRef(null)

  // Refetch whenever an effective filter changes (debounced q).
  useEffect(() => {
    activeQuery.current = { status: filters.status, q: debouncedQ, sort: filters.sort }
    load(activeQuery.current)
  }, [load, filters.status, filters.sort, debouncedQ])

  const refresh = useCallback(() => load(activeQuery.current), [load])

  const create = useCallback(
    async (data) => {
      const created = await api.create(data)
      await refresh()
      return created
    },
    [refresh],
  )

  const update = useCallback(
    async (id, data) => {
      let updated
      try {
        updated = await api.update(id, data)
      } catch (err) {
        if (err.status !== 404) throw err
        // Deleted elsewhere (another tab or device): drop the stale row and
        // say so, rather than a bare "Application not found" on every retry.
        await refresh()
        throw Object.assign(new Error('This application no longer exists'), { status: 404 })
      }
      await refresh()
      return updated
    },
    [refresh],
  )

  const remove = useCallback(
    async (id) => {
      try {
        await api.remove(id)
      } catch (err) {
        // A 404 means it's already gone, which is what the user asked for.
        if (err.status !== 404) throw err
      }
      await refresh()
    },
    [refresh],
  )

  return {
    applications,
    stats,
    loading,
    error,
    filters,
    setFilters,
    refresh,
    create,
    update,
    remove,
  }
}

export default useApplications
