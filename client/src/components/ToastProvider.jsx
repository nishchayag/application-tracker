import { useCallback, useMemo, useRef, useState } from 'react'
import { ToastContext } from './toastContext'

const TONE_STYLES = {
  success: 'bg-green-600',
  error: 'bg-red-600',
}

/**
 * Provides toast notifications. Toasts auto-dismiss after 4s and are announced
 * via one polite aria-live region. It is deliberately not aria-atomic (that
 * would re-read every visible toast when one is added), and the toasts carry
 * no role of their own (role="status" is itself a live region, and nesting
 * live regions can announce a message twice).
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(
    (tone, message) => {
      const id = ++idRef.current
      setToasts((list) => [...list, { id, tone, message }])
      setTimeout(() => dismiss(id), 4000)
    },
    [dismiss],
  )

  const toast = useMemo(
    () => ({
      success: (msg) => push('success', msg),
      error: (msg) => push('error', msg),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Anchored on both sides on phones so a long message (e.g. a company
          name with no spaces) wraps inside the screen instead of running off
          the left edge; right-aligned and capped at max-w-sm from sm up. */}
      <div
        className="pointer-events-none fixed right-4 bottom-4 left-4 z-[100] flex flex-col items-end gap-2 sm:left-auto"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex max-w-sm items-center gap-3 rounded-lg px-4 py-3 text-sm text-white shadow-lg ${TONE_STYLES[t.tone]}`}
          >
            <span className="min-w-0 [overflow-wrap:anywhere]">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="shrink-0 text-white/80 hover:text-white"
            >
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M6.28 6.28a.75.75 0 011.06 0L10 8.94l2.66-2.66a.75.75 0 111.06 1.06L11.06 10l2.66 2.66a.75.75 0 11-1.06 1.06L10 11.06l-2.66 2.66a.75.75 0 01-1.06-1.06L8.94 10 6.28 7.34a.75.75 0 010-1.06z" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export default ToastProvider
