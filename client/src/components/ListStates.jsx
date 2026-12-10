import { PRIMARY_BUTTON, SECONDARY_BUTTON } from './buttonStyles'
import { AlertIcon, BriefcaseIcon, PlusIcon, SearchIcon } from './Icons'

/** Placeholder rows shown on the first load. */
export function ListSkeleton({ rows = 5 }) {
  return (
    <div
      role="status"
      aria-label="Loading applications"
      className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4 motion-safe:animate-pulse">
          <div className="h-4 w-1/4 rounded bg-slate-200" />
          <div className="hidden h-4 w-1/5 rounded bg-slate-200 sm:block" />
          <div className="h-5 w-20 rounded-full bg-slate-200" />
          <div className="ml-auto h-4 w-24 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  )
}

function Panel({ icon, title, children }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-500">{icon}</div>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {children}
    </div>
  )
}

/** No applications exist at all. */
export function EmptyState({ onAdd }) {
  return (
    <Panel
      icon={<BriefcaseIcon className="h-6 w-6" />}
      title="No applications yet — add your first one"
    >
      <p className="mt-1 max-w-sm text-sm text-slate-500">
        Track every portal in one place: statuses, links and assessment deadlines.
      </p>
      <button type="button" onClick={onAdd} className={`mt-5 ${PRIMARY_BUTTON}`}>
        <PlusIcon className="h-4 w-4" />
        Add application
      </button>
    </Panel>
  )
}

/** Applications exist, but none match the current search/filter. */
export function NoResults({ onClear }) {
  return (
    <Panel icon={<SearchIcon className="h-6 w-6" />} title="No applications match your filters">
      <p className="mt-1 text-sm text-slate-500">Try a different company name or status.</p>
      <button type="button" onClick={onClear} className={`mt-5 ${SECONDARY_BUTTON}`}>
        Clear filters
      </button>
    </Panel>
  )
}

/** Load failure with a retry action. */
export function ErrorBanner({ error, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center"
    >
      <div className="flex flex-1 items-start gap-2 text-sm text-red-800">
        <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <span className="font-semibold">Couldn’t load applications.</span>{' '}
          {error?.message || 'Please check your connection and try again.'}
        </p>
      </div>
      <button type="button" onClick={onRetry} className={SECONDARY_BUTTON}>
        Retry
      </button>
    </div>
  )
}
