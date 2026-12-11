import { useState } from 'react'
import { Modal } from './Modal'
import { DANGER_BUTTON, SECONDARY_BUTTON } from './buttonStyles'

/**
 * Confirmation dialog for destructive actions. `onConfirm` may return a
 * promise; the buttons are disabled until it settles. Cancel gets initial
 * focus so Enter never deletes by accident.
 */
export function ConfirmDialog({ title, message, confirmLabel = 'Delete', onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false)

  const handleConfirm = async () => {
    setBusy(true)
    try {
      await onConfirm()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={title} labelledById="confirm-title" onClose={busy ? () => {} : onCancel}>
      {/* overflow-wrap: anywhere so a long unbroken company name wraps instead
          of making the dialog scroll sideways. */}
      <p className="text-sm [overflow-wrap:anywhere] text-slate-600">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          data-autofocus
          className={SECONDARY_BUTTON}
        >
          Cancel
        </button>
        <button type="button" onClick={handleConfirm} disabled={busy} className={DANGER_BUTTON}>
          {busy ? 'Deleting…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

export default ConfirmDialog
