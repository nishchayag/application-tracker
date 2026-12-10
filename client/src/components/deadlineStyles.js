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
