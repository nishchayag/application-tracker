import { getDeadlineState } from '../utils/deadline'
import { DeadlineInfo } from './DeadlineInfo'
import { DEADLINE_STYLES } from './deadlineStyles'
import { ExternalLinkIcon, PencilIcon, TrashIcon } from './Icons'
import { StatusSelect } from './StatusSelect'

const ICON_BUTTON =
  'rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none'

function PostingLink({ application, className = '' }) {
  if (!application.link) return null
  return (
    <a
      href={application.link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open job posting for ${application.company} (opens in a new tab)`}
      title="Open job posting"
      className={`inline-flex shrink-0 rounded p-0.5 text-slate-400 hover:text-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none ${className}`}
    >
      <ExternalLinkIcon className="h-4 w-4" />
    </a>
  )
}

function RowActions({ application, onEdit, onDelete }) {
  const name = `${application.company} – ${application.role}`
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        onClick={() => onEdit(application)}
        aria-label={`Edit ${name}`}
        title="Edit"
        className={ICON_BUTTON}
      >
        <PencilIcon className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onDelete(application)}
        aria-label={`Delete ${name}`}
        title="Delete"
        className={`${ICON_BUTTON} hover:bg-red-50 hover:text-red-600`}
      >
        <TrashIcon className="h-4 w-4" />
      </button>
    </div>
  )
}

/**
 * Applications as a table on md+ screens and as stacked cards below that.
 * Rows with an overdue / due-soon deadline get a tinted background on top of
 * the labelled deadline cell.
 */
export function ApplicationList({
  applications,
  onEdit,
  onDelete,
  onStatusChange,
  pendingStatuses,
}) {
  const rows = applications.map((application) => ({
    application,
    highlight: DEADLINE_STYLES[getDeadlineState(application.deadline, application.status)],
    pendingStatus: pendingStatuses.get(application._id),
  }))

  return (
    <>
      {/* Desktop: table. A long unbroken company name may break anywhere, but the
          column keeps a minimum width so normal names stay whole; the container
          scrolls rather than clips, so row actions can never be pushed out of
          reach. */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr className="text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <th scope="col" className="px-4 py-3">
                Company
              </th>
              <th scope="col" className="px-4 py-3">
                Role
              </th>
              <th scope="col" className="px-4 py-3">
                Source
              </th>
              <th scope="col" className="px-4 py-3">
                Status
              </th>
              <th scope="col" className="px-4 py-3">
                Deadline
              </th>
              <th scope="col" className="px-4 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(({ application, highlight, pendingStatus }) => (
              <tr key={application._id} className={highlight ? highlight.row : undefined}>
                <td className="min-w-40 px-4 py-3 align-top">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium [overflow-wrap:anywhere] text-slate-900">
                      {application.company}
                    </span>
                    <PostingLink application={application} />
                  </div>
                </td>
                <td className="px-4 py-3 align-top text-sm break-words text-slate-700">
                  {application.role}
                </td>
                <td className="px-4 py-3 align-top text-sm text-slate-600">{application.source}</td>
                <td className="px-4 py-3 align-top">
                  <StatusSelect
                    application={application}
                    onChange={onStatusChange}
                    pendingStatus={pendingStatus}
                  />
                </td>
                <td className="px-4 py-3 align-top">
                  <DeadlineInfo deadline={application.deadline} status={application.status} />
                </td>
                <td className="px-4 py-3 align-top">
                  <RowActions application={application} onEdit={onEdit} onDelete={onDelete} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: cards */}
      <ul className="flex flex-col gap-3 md:hidden">
        {rows.map(({ application, highlight, pendingStatus }) => (
          <li
            key={application._id}
            className={`rounded-xl border border-l-4 border-slate-200 p-4 shadow-sm ${
              highlight ? `${highlight.row} ${highlight.accent}` : 'border-l-slate-200 bg-white'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate font-medium text-slate-900">{application.company}</h3>
                  <PostingLink application={application} />
                </div>
                <p className="truncate text-sm text-slate-600">{application.role}</p>
              </div>
              <RowActions application={application} onEdit={onEdit} onDelete={onDelete} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusSelect
                application={application}
                onChange={onStatusChange}
                pendingStatus={pendingStatus}
              />
              <span className="text-xs text-slate-500">via {application.source}</span>
            </div>
            <div className="mt-3">
              <DeadlineInfo deadline={application.deadline} status={application.status} />
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

export default ApplicationList
