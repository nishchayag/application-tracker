import { useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

/**
 * Accessible modal dialog.
 *
 * - role="dialog" + aria-modal, labelled by its title.
 * - Rendered in a portal on document.body.
 * - Focus moves into the dialog on open (to a [data-autofocus] element if one
 *   exists) and is restored to the opener on close.
 * - Focus is trapped (Tab / Shift+Tab cycle within the dialog).
 * - Escape or a backdrop click closes it; body scroll is locked while open.
 */
export function Modal({ title, onClose, children, labelledById = 'modal-title' }) {
  const dialogRef = useRef(null)
  const previouslyFocused = useRef(null)

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
        return
      }
      if (e.key === 'Tab') {
        const nodes = dialogRef.current?.querySelectorAll(FOCUSABLE)
        if (!nodes || nodes.length === 0) {
          e.preventDefault()
          return
        }
        const first = nodes[0]
        const last = nodes[nodes.length - 1]
        // Clicking non-interactive content (e.g. the title) focuses the dialog
        // container itself (tabIndex -1). Treat that like being on the first
        // control, or Shift+Tab would move focus to the page behind.
        const active = document.activeElement
        const atStart = active === first || active === dialogRef.current
        if (e.shiftKey && atStart) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    },
    [onClose],
  )

  useEffect(() => {
    previouslyFocused.current = document.activeElement

    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    // Focus the element marked data-autofocus, else the first focusable
    // element, else the dialog itself.
    const preferred = dialogRef.current?.querySelector('[data-autofocus]')
    const nodes = dialogRef.current?.querySelectorAll(FOCUSABLE)
    if (preferred) {
      preferred.focus()
    } else if (nodes && nodes.length > 0) {
      nodes[0].focus()
    } else {
      dialogRef.current?.focus()
    }

    return () => {
      document.body.style.overflow = overflow
      previouslyFocused.current?.focus?.()
    }
  }, [])

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledById}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-xl focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 id={labelledById} className="text-lg font-semibold text-gray-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M6.28 6.28a.75.75 0 011.06 0L10 8.94l2.66-2.66a.75.75 0 111.06 1.06L11.06 10l2.66 2.66a.75.75 0 11-1.06 1.06L10 11.06l-2.66 2.66a.75.75 0 01-1.06-1.06L8.94 10 6.28 7.34a.75.75 0 010-1.06z" />
            </svg>
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export default Modal
