// Shared Tailwind class strings for buttons, so every button in the app has
// the same size, focus ring and disabled treatment.
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2'
const DISABLED = 'disabled:cursor-not-allowed disabled:opacity-60'

export const PRIMARY_BUTTON = `inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 focus-visible:ring-indigo-500 ${FOCUS} ${DISABLED}`

export const SECONDARY_BUTTON = `inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 focus-visible:ring-indigo-500 ${FOCUS} ${DISABLED}`

export const DANGER_BUTTON = `inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-500 focus-visible:ring-red-500 ${FOCUS} ${DISABLED}`
