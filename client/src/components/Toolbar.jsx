import { SORT_OPTIONS, STATUSES } from '../constants/applications'
import { SearchIcon } from './Icons'

// Controls use 16px text on phones (sm:text-sm from 640px up): iOS Safari
// zooms the whole page when focusing a control with a smaller font.
const SELECT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white py-2 pr-8 pl-3 text-base text-slate-900 sm:text-sm shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none'

/**
 * Search / filter / sort controls. The search input updates immediately; the
 * 300ms debounce before it reaches the API lives in useApplications.
 */
export function Toolbar({ filters, onChange }) {
  const set = (key) => (e) => onChange((prev) => ({ ...prev, [key]: e.target.value }))

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <label htmlFor="search" className="sr-only">
          Search by company
        </label>
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          id="search"
          type="search"
          value={filters.q}
          onChange={set('q')}
          placeholder="Search by company…"
          autoComplete="off"
          // The server rejects longer searches (400), which would replace the
          // list with an error banner.
          maxLength={100}
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-base text-slate-900 sm:text-sm shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:flex">
        <div className="sm:w-44">
          <label htmlFor="status-filter" className="sr-only">
            Filter by status
          </label>
          <select
            id="status-filter"
            value={filters.status}
            onChange={set('status')}
            className={SELECT_CLASS}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:w-48">
          <label htmlFor="sort" className="sr-only">
            Sort by
          </label>
          <select id="sort" value={filters.sort} onChange={set('sort')} className={SELECT_CLASS}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}

export default Toolbar
