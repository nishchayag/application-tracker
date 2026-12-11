import { STATUSES, STATUS_STYLES } from '../constants/applications'
import { ChevronDownIcon } from './Icons'

/**
 * The status badge doubles as the quick status-change control: a native
 * <select> styled as a colored pill, so each row shows its status at a glance
 * and can be changed in one interaction (keyboard and screen-reader friendly).
 * While a change is saving it shows the new value, disabled.
 */
export function StatusSelect({ application, onChange, pendingStatus }) {
  const { company, role } = application
  // While a change is saving, show the chosen status rather than the old one.
  const status = pendingStatus ?? application.status
  const saving = pendingStatus !== undefined
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.Ghosted

  return (
    <div className="relative inline-flex">
      <select
        value={status}
        disabled={saving}
        aria-busy={saving}
        onChange={(e) => onChange(application, e.target.value)}
        aria-label={`Status for ${company} – ${role}`}
        className={`cursor-pointer appearance-none rounded-full py-1 pr-7 pl-2.5 text-base font-medium sm:text-xs ring-1 ring-inset transition-opacity focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:cursor-wait disabled:opacity-60 ${style}`}
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 opacity-70" />
    </div>
  )
}

export default StatusSelect
