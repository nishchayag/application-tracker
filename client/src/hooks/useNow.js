import { useEffect, useState } from 'react'

/**
 * Re-renders the caller every `intervalMs` (default: one minute) so relative
 * deadline text ("in 5 hours") and due-soon / overdue highlighting stay
 * current while the page is left open.
 */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

export default useNow
