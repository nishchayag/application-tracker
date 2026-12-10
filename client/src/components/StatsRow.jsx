const TILES = [
  { key: 'total', label: 'Total', get: (s) => s.total },
  { key: 'active', label: 'Active', get: (s) => s.active },
  { key: 'interviews', label: 'Interviews', get: (s) => s.byStatus?.Interview ?? 0 },
  { key: 'offers', label: 'Offers', get: (s) => s.byStatus?.Offer ?? 0 },
  { key: 'dueSoon', label: 'Due soon', get: (s) => s.dueSoon, alert: 'amber' },
  { key: 'overdue', label: 'Overdue', get: (s) => s.overdue, alert: 'red' },
]

// Emphasis applied to the alert tiles only when their count is above zero.
const ALERT_STYLES = {
  amber: 'border-amber-300 bg-amber-50 [&_dd]:text-amber-700 [&_dt]:text-amber-800',
  red: 'border-red-300 bg-red-50 [&_dd]:text-red-700 [&_dt]:text-red-800',
}

/**
 * Summary tiles from the /stats endpoint. Shows skeleton numbers while
 * loading, or a dash when stats couldn't be loaded at all.
 */
export function StatsRow({ stats, unavailable = false }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {TILES.map((tile) => {
        const value = stats ? tile.get(stats) : null
        const emphasised = tile.alert && value > 0
        return (
          <div
            key={tile.key}
            className={`rounded-xl border px-4 py-3 shadow-sm ${
              emphasised ? ALERT_STYLES[tile.alert] : 'border-slate-200 bg-white'
            }`}
          >
            <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              {tile.label}
            </dt>
            <dd className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
              {unavailable ? (
                <span className="text-slate-400">—</span>
              ) : value === null ? (
                <span className="inline-block h-7 w-10 rounded bg-slate-200 motion-safe:animate-pulse">
                  <span className="sr-only">Loading</span>
                </span>
              ) : (
                value
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

export default StatsRow
