import { useCallback, useState } from 'react'
import { ApplicationFormModal } from '../components/ApplicationFormModal'
import { ApplicationList } from '../components/ApplicationList'
import { PRIMARY_BUTTON } from '../components/buttonStyles'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PlusIcon } from '../components/Icons'
import { EmptyState, ErrorBanner, ListSkeleton, NoResults } from '../components/ListStates'
import { StatsRow } from '../components/StatsRow'
import { useToast } from '../components/toastContext'
import { Toolbar } from '../components/Toolbar'
import { useApplications } from '../hooks/useApplications'
import { useNow } from '../hooks/useNow'

/**
 * The single page of the app: composes stats, toolbar, list and the
 * add/edit/delete dialogs, and turns mutation outcomes into toasts.
 */
export default function Dashboard() {
  const {
    applications,
    stats,
    loading,
    error,
    filters,
    setFilters,
    refresh,
    create,
    update,
    remove,
  } = useApplications()
  const toast = useToast()
  useNow() // keep relative times and deadline highlighting fresh

  // null = closed; { application: null } = create; { application } = edit.
  const [formState, setFormState] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  // Status changes in flight: application id -> the status being saved. The
  // row shows that value (disabled) until the server confirms, instead of
  // snapping back to the old status.
  const [pendingStatuses, setPendingStatuses] = useState(() => new Map())

  const openCreate = () => setFormState({ application: null })
  const closeForm = () => setFormState(null)
  const clearFilters = () => setFilters((prev) => ({ ...prev, q: '', status: '' }))

  const handleSubmit = async (payload) => {
    const editing = formState?.application
    try {
      if (editing) {
        await update(editing._id, payload)
        toast.success(`Updated ${payload.company ?? editing.company}`)
      } else {
        await create(payload)
        toast.success(`Added ${payload.company}`)
      }
      closeForm()
    } catch (err) {
      toast.error(`Couldn’t ${editing ? 'save changes' : 'add application'}: ${err.message}`)
      throw err // let the form map validation details onto its fields
    }
  }

  const handleStatusChange = useCallback(
    async (application, status) => {
      const { _id: id } = application
      setPendingStatuses((prev) => new Map(prev).set(id, status))
      try {
        await update(id, { status })
        toast.success(`${application.company} moved to ${status}`)
      } catch (err) {
        toast.error(`Couldn’t update status: ${err.message}`)
      } finally {
        setPendingStatuses((prev) => {
          const next = new Map(prev)
          next.delete(id)
          return next
        })
      }
    },
    [update, toast],
  )

  const handleDelete = async () => {
    const target = deleteTarget
    try {
      await remove(target._id)
      toast.success(`Deleted ${target.company}`)
      setDeleteTarget(null)
    } catch (err) {
      toast.error(`Couldn’t delete ${target.company}: ${err.message}`)
    }
  }

  const firstLoad = loading && stats === null

  let content
  if (error && stats === null) {
    content = null // nothing loaded yet; the error banner says why
  } else if (firstLoad) {
    content = <ListSkeleton />
  } else if (stats?.total === 0) {
    content = <EmptyState onAdd={openCreate} />
  } else if (applications.length === 0) {
    // Empty while a new filter is loading: show placeholders, not a bare table.
    content = loading ? <ListSkeleton /> : <NoResults onClear={clearFilters} />
  } else {
    content = (
      <div
        aria-busy={loading}
        className={`transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}
      >
        <ApplicationList
          applications={applications}
          onEdit={(application) => setFormState({ application })}
          onDelete={setDeleteTarget}
          onStatusChange={handleStatusChange}
          pendingStatuses={pendingStatuses}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">App Tracker</h1>
            <p className="hidden text-sm text-slate-500 sm:block">
              Every application, status and deadline in one place.
            </p>
          </div>
          <button type="button" onClick={openCreate} className={PRIMARY_BUTTON}>
            <PlusIcon className="h-4 w-4" />
            Add application
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
        <section aria-label="Summary">
          <StatsRow stats={stats} unavailable={Boolean(error) && stats === null} />
        </section>

        <section aria-label="Applications" className="flex flex-col gap-4">
          <Toolbar filters={filters} onChange={setFilters} />
          {error && <ErrorBanner error={error} onRetry={refresh} />}
          {content}
        </section>
      </main>

      {formState && (
        <ApplicationFormModal
          application={formState.application}
          onSubmit={handleSubmit}
          onClose={closeForm}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete application?"
          message={`This permanently removes ${deleteTarget.company} – ${deleteTarget.role}. This can’t be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}
