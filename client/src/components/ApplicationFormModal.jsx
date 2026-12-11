import { useRef, useState } from 'react'
import { SOURCES, STATUSES } from '../constants/applications'
import {
  LIMITS,
  buildCreatePayload,
  buildUpdatePayload,
  mapServerErrors,
  toFormValues,
  validateApplication,
} from '../utils/applicationForm'
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from './buttonStyles'
import { Modal } from './Modal'

// 16px text on phones (iOS Safari zooms in on focus below 16px), 14px from sm up.
const INPUT_BASE =
  'mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-base text-slate-900 sm:text-sm shadow-sm placeholder:text-slate-400 focus:ring-2 focus:outline-none'
const inputClass = (hasError) =>
  `${INPUT_BASE} ${
    hasError
      ? 'border-red-400 focus:border-red-500 focus:ring-red-500/30'
      : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/30'
  }`

// Field order, used to focus the first invalid field after a failed submit.
const FIELD_ORDER = ['company', 'role', 'source', 'status', 'deadline', 'link', 'notes']

const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone

/** Label + control + inline error/hint, wired up with aria attributes. */
function Field({ id, label, required, error, hint, children }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
        {required && (
          <span className="text-red-600" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children({
        id,
        // The visual asterisk is aria-hidden, so announce "required" here.
        'aria-required': required || undefined,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy,
      })}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

/**
 * Add / edit form in a modal.
 *
 * `onSubmit(payload)` performs the request and should reject on failure; a
 * rejection carrying the server's validation `details` is mapped back onto the
 * matching fields. Pass `application` to edit, omit it to create.
 */
export function ApplicationFormModal({ application, onSubmit, onClose }) {
  const isEdit = Boolean(application)
  const [values, setValues] = useState(() => toFormValues(application))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const formRef = useRef(null)

  const setField = (name) => (e) => {
    const { value } = e.target
    setValues((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const focusFirstError = (fieldErrors) => {
    const first = FIELD_ORDER.find((name) => fieldErrors[name])
    if (first) formRef.current?.querySelector(`[name="${first}"]`)?.focus()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')

    const clientErrors = validateApplication(values)
    // A half-filled datetime-local (date but no time) reports value "", which
    // looks exactly like "no deadline"; only validity.badInput tells them
    // apart. Without this check the deadline would be silently dropped (on
    // create) or deleted (on edit).
    const deadlineInput = formRef.current?.elements.namedItem('deadline')
    if (deadlineInput?.validity?.badInput) {
      clientErrors.deadline = 'Enter both a date and a time, or clear the field'
    }
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors)
      focusFirstError(clientErrors)
      return
    }

    const payload = isEdit ? buildUpdatePayload(values, application) : buildCreatePayload(values)
    if (isEdit && Object.keys(payload).length === 0) {
      onClose() // nothing changed
      return
    }

    setSaving(true)
    try {
      await onSubmit(payload)
    } catch (err) {
      const serverErrors = mapServerErrors(err?.details)
      setErrors(serverErrors)
      focusFirstError(serverErrors)
      setFormError(
        Object.keys(serverErrors).length > 0
          ? 'Please fix the highlighted fields.'
          : err?.message || 'Something went wrong. Please try again.',
      )
      setSaving(false)
    }
    // On success the parent closes (unmounts) the modal.
  }

  return (
    <Modal
      title={isEdit ? 'Edit application' : 'Add application'}
      labelledById="application-form-title"
      onClose={saving ? () => {} : onClose}
    >
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="company" label="Company" required error={errors.company}>
            {(aria) => (
              <input
                {...aria}
                name="company"
                type="text"
                value={values.company}
                onChange={setField('company')}
                maxLength={LIMITS.company}
                autoComplete="organization"
                data-autofocus
                className={inputClass(errors.company)}
              />
            )}
          </Field>

          <Field id="role" label="Role" required error={errors.role}>
            {(aria) => (
              <input
                {...aria}
                name="role"
                type="text"
                value={values.role}
                onChange={setField('role')}
                maxLength={LIMITS.role}
                placeholder="e.g. SDE Intern"
                className={inputClass(errors.role)}
              />
            )}
          </Field>

          <Field id="source" label="Source" error={errors.source}>
            {(aria) => (
              <select
                {...aria}
                name="source"
                value={values.source}
                onChange={setField('source')}
                className={inputClass(errors.source)}
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <Field id="status" label="Status" error={errors.status}>
            {(aria) => (
              <select
                {...aria}
                name="status"
                value={values.status}
                onChange={setField('status')}
                className={inputClass(errors.status)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <Field
          id="deadline"
          label="Deadline"
          error={errors.deadline}
          hint={`Optional. Your local time (${TIME_ZONE}).`}
        >
          {(aria) => (
            <input
              {...aria}
              name="deadline"
              type="datetime-local"
              value={values.deadline}
              onChange={setField('deadline')}
              className={inputClass(errors.deadline)}
            />
          )}
        </Field>

        <Field
          id="link"
          label="Link"
          error={errors.link}
          hint="Optional. Job posting or portal URL."
        >
          {(aria) => (
            <input
              {...aria}
              name="link"
              type="url"
              value={values.link}
              onChange={setField('link')}
              placeholder="https://"
              className={inputClass(errors.link)}
            />
          )}
        </Field>

        <Field
          id="notes"
          label="Notes"
          error={errors.notes}
          hint={`${values.notes.length}/${LIMITS.notes} characters`}
        >
          {(aria) => (
            <textarea
              {...aria}
              name="notes"
              rows={3}
              value={values.notes}
              onChange={setField('notes')}
              className={inputClass(errors.notes)}
            />
          )}
        </Field>

        <div className="mt-2 flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={saving} className={SECONDARY_BUTTON}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={PRIMARY_BUTTON}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add application'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default ApplicationFormModal
