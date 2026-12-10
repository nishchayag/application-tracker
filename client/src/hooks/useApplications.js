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

  const debouncedQ = useDebouncedValue(filters.q, 300)

  // Guards against out-of-order responses clobbering newer ones.
  const requestId = useRef(0)

  const load = useCallback(
    async ({ status, q, sort }) => {
      const current = ++requestId.current
      setLoading(true)
      setError(null)
      try {
        const [listData, statsData] = await Promise.all([
          api.list({ status, q, sort }),
          api.stats(),
        ])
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
    },
    [],
  )

  // Refetch whenever an effective filter changes (debounced q).
  useEffect(() => {
    // load() flips `loading` on before it fetches; that one extra render is
    // intended, and all later updates happen asynchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load({ status: filters.status, q: debouncedQ, sort: filters.sort })
  }, [load, filters.status, filters.sort, debouncedQ])

  const refresh = useCallback(() => {
    return load({ status: filters.status, q: debouncedQ, sort: filters.sort })
  }, [load, filters.status, filters.sort, debouncedQ])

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
      const updated = await api.update(id, data)
      await refresh()
      return updated
    },
    [refresh],
  )

  const remove = useCallback(
    async (id) => {
      await api.remove(id)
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
