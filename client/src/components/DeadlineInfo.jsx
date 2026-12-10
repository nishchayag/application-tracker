import { formatDateTime, formatRelative, getDeadlineState } from '../utils/deadline'
import { AlertIcon, ClockIcon } from './Icons'

// Highlight styles per deadline state. Every highlighted state also carries a
// text label, so the meaning never depends on color alone.
export const DEADLINE_STYLES = {
  overdue: {
    label: 'Overdue',
    Icon: AlertIcon,
    pill: 'bg-red-100 text-red-800 ring-red-600/20',
    text: 'text-red-700',
    row: 'bg-red-50/70',
    accent: 'border-l-red-500',
  },
  dueSoon: {
    label: 'Due soon',
    Icon: ClockIcon,
    pill: 'bg-amber-100 text-amber-900 ring-amber-600/30',
    text: 'text-amber-800',
    row: 'bg-amber-50/70',
    accent: 'border-l-amber-500',
  },
}

/** Deadline cell: absolute local date/time, relative text and a state label. */
export function DeadlineInfo({ deadline, status }) {
  if (!deadline) {
    return (
      <span className="text-sm text-slate-400">
        <span aria-hidden="true">—</span>
        <span className="sr-only">No deadline</span>
      </span>
    )
  }

  const ui = DEADLINE_STYLES[getDeadlineState(deadline, status)]

  return (
    <div className="flex flex-col gap-1">
      <time dateTime={new Date(deadline).toISOString()} className="text-sm text-slate-900">
        {formatDateTime(deadline)}
      </time>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`text-xs ${ui ? `font-medium ${ui.text}` : 'text-slate-500'}`}>
          {formatRelative(deadline)}
        </span>
        {ui && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${ui.pill}`}
          >
            <ui.Icon className="h-3 w-3" />
            {ui.label}
          </span>
        )}
      </div>
    </div>
  )
}

export default DeadlineInfo
