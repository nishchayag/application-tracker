import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../api/applications'
import { ToastProvider } from '../components/ToastProvider'
import Dashboard from './Dashboard'

vi.mock('../api/applications')

const HOUR = 60 * 60 * 1000

const APPLICATIONS = [
  {
    _id: 'a1',
    company: 'Google',
    role: 'SWE Intern',
    source: 'LinkedIn',
    status: 'Assessment',
    deadline: new Date(Date.now() + 5 * HOUR).toISOString(),
    link: 'https://careers.google.com/jobs/1',
  },
  {
    _id: 'a2',
    company: 'Amazon',
    role: 'SDE Intern',
    source: 'Superset',
    status: 'Interview',
    deadline: new Date(Date.now() - 24 * HOUR).toISOString(),
  },
  {
    _id: 'a3',
    company: 'Zomato',
    role: 'Product Intern',
    source: 'Referral',
    status: 'Offer',
  },
]

const STATS = {
  total: 3,
  active: 2,
  dueSoon: 1,
  overdue: 1,
  byStatus: { Applied: 0, Assessment: 1, Interview: 1, Offer: 1, Rejected: 0, Ghosted: 0 },
}

const EMPTY_STATS = {
  total: 0,
  active: 0,
  dueSoon: 0,
  overdue: 0,
  byStatus: { Applied: 0, Assessment: 0, Interview: 0, Offer: 0, Rejected: 0, Ghosted: 0 },
}

const renderDashboard = () =>
  render(
    <ToastProvider>
      <Dashboard />
    </ToastProvider>,
  )

beforeEach(() => {
  vi.resetAllMocks()
})

describe('Dashboard', () => {
  it('renders a row per application with status, deadline label and link', async () => {
    api.list.mockResolvedValue(APPLICATIONS)
    api.stats.mockResolvedValue(STATS)
    renderDashboard()

    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1) // skip header
    expect(rows).toHaveLength(3)

    const google = rows[0]
    expect(within(google).getByText('Google')).toBeInTheDocument()
    expect(within(google).getByRole('combobox', { name: /status for google/i })).toHaveValue(
      'Assessment',
    )
    expect(within(google).getByText('Due soon')).toBeInTheDocument()
    expect(within(google).getByText('in 5 hours')).toBeInTheDocument()
    expect(
      within(google).getByRole('link', { name: /open job posting for google/i }),
    ).toHaveAttribute('href', 'https://careers.google.com/jobs/1')

    expect(within(rows[1]).getByText('Overdue')).toBeInTheDocument()
    expect(within(rows[2]).getByText('No deadline')).toBeInTheDocument()
    expect(within(rows[2]).queryByText(/overdue|due soon/i)).not.toBeInTheDocument()

    // Stats tiles
    const summary = screen.getByRole('region', { name: 'Summary' })
    expect(within(summary).getByText('Total').nextSibling).toHaveTextContent('3')
    expect(within(summary).getByText('Overdue').nextSibling).toHaveTextContent('1')
  })

  it('shows the empty state when there are no applications', async () => {
    api.list.mockResolvedValue([])
    api.stats.mockResolvedValue(EMPTY_STATS)
    renderDashboard()

    expect(await screen.findByText('No applications yet — add your first one')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('shows the no-results state when filters match nothing', async () => {
    api.list.mockResolvedValue([])
    api.stats.mockResolvedValue(STATS)
    renderDashboard()

    expect(await screen.findByText('No applications match your filters')).toBeInTheDocument()
  })

  it('sends a trimmed, debounced search term', async () => {
    api.list.mockResolvedValue(APPLICATIONS)
    api.stats.mockResolvedValue(STATS)
    renderDashboard()
    await screen.findByRole('table')

    await userEvent.type(screen.getByLabelText('Search by company'), '  goo  ')
    await waitFor(() =>
      expect(api.list).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'goo' })),
    )
    // Initial load + one debounced search, not one request per keystroke.
    expect(api.list).toHaveBeenCalledTimes(2)
  })

  it('shows an error banner and retries', async () => {
    api.list.mockRejectedValueOnce(new Error('Network down')).mockResolvedValue(APPLICATIONS)
    api.stats.mockResolvedValue(STATS)
    renderDashboard()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Network down')

    await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('table')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('quick status change', () => {
  it('keeps showing the chosen status while the update is saving', async () => {
    api.list.mockResolvedValue(APPLICATIONS)
    api.stats.mockResolvedValue(STATS)
    let finishUpdate
    api.update.mockImplementation(() => new Promise((resolve) => (finishUpdate = resolve)))
    renderDashboard()

    const table = await screen.findByRole('table')
    const select = within(table).getByRole('combobox', { name: /status for google/i })
    await userEvent.selectOptions(select, 'Interview')

    expect(api.update).toHaveBeenCalledWith('a1', { status: 'Interview' })
    expect(select).toHaveValue('Interview') // not snapped back to "Assessment"
    expect(select).toBeDisabled()

    finishUpdate({ ...APPLICATIONS[0], status: 'Interview' })
    await waitFor(() => expect(select).toBeEnabled())
  })
})

describe('filters vs in-flight saves', () => {
  it('refetches with the current filters when a save finishes after a filter change', async () => {
    api.list.mockImplementation(async ({ status } = {}) =>
      status ? APPLICATIONS.filter((a) => a.status === status) : APPLICATIONS,
    )
    api.stats.mockResolvedValue(STATS)
    let finishUpdate
    api.update.mockImplementation(() => new Promise((resolve) => (finishUpdate = resolve)))
    renderDashboard()

    const table = await screen.findByRole('table')
    // Start a status change on Google, then filter to Offer while it saves.
    await userEvent.selectOptions(
      within(table).getByRole('combobox', { name: /status for google/i }),
      'Interview',
    )
    await userEvent.selectOptions(screen.getByLabelText('Filter by status'), 'Offer')
    await waitFor(() =>
      expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2),
    )

    finishUpdate({ ...APPLICATIONS[0], status: 'Interview' })
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(3))

    // The post-save refetch must use the filter the user can see.
    expect(api.list).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'Offer' }))
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2) // header + Zomato
  })
})

describe('an application deleted elsewhere (404)', () => {
  const notFound = () => Object.assign(new Error('Application not found'), { status: 404 })
  const WITHOUT_GOOGLE = APPLICATIONS.slice(1)

  beforeEach(() => {
    // First load shows Google; any later refetch reflects that it's gone.
    api.list.mockResolvedValueOnce(APPLICATIONS).mockResolvedValue(WITHOUT_GOOGLE)
    api.stats.mockResolvedValue(STATS)
  })

  it('treats deleting it as done and drops the stale row', async () => {
    api.remove.mockRejectedValue(notFound())
    renderDashboard()

    const table = await screen.findByRole('table')
    await userEvent.click(within(table).getByRole('button', { name: /^Delete Google/ }))
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }),
    )

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(within(screen.getByRole('table')).queryByText('Google')).not.toBeInTheDocument()
    expect(screen.queryByText(/couldn’t delete/i)).not.toBeInTheDocument()
  })

  it('drops the stale row and explains why when a status change hits a 404', async () => {
    api.update.mockRejectedValue(notFound())
    renderDashboard()

    const table = await screen.findByRole('table')
    await userEvent.selectOptions(
      within(table).getByRole('combobox', { name: /status for google/i }),
      'Interview',
    )

    await waitFor(() =>
      expect(within(screen.getByRole('table')).queryByText('Google')).not.toBeInTheDocument(),
    )
    expect(screen.getByText(/no longer exists/i)).toBeInTheDocument()
  })
})

describe('search length', () => {
  it('never sends a search longer than the server accepts (100 characters)', async () => {
    api.list.mockResolvedValue(APPLICATIONS)
    api.stats.mockResolvedValue(STATS)
    renderDashboard()
    await screen.findByRole('table')

    const search = screen.getByLabelText('Search by company')
    await userEvent.click(search)
    await userEvent.paste('x'.repeat(150))

    expect(search.value).toHaveLength(100)
    await waitFor(() =>
      expect(api.list).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'x'.repeat(100) })),
    )
  })
})
