import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApplicationFormModal } from './ApplicationFormModal'

function setup(props = {}) {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue(undefined)
  const onClose = vi.fn()
  const user = userEvent.setup()
  render(<ApplicationFormModal onSubmit={onSubmit} onClose={onClose} {...props} />)
  return { user, onSubmit, onClose }
}

describe('ApplicationFormModal', () => {
  it('shows inline errors and does not submit an invalid form', async () => {
    const { user, onSubmit } = setup()

    await user.type(screen.getByLabelText(/link/i), 'not-a-url')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText('Company is required')).toBeInTheDocument()
    expect(screen.getByText('Role is required')).toBeInTheDocument()
    expect(screen.getByText(/starting with http/)).toBeInTheDocument()

    const company = screen.getByLabelText(/company/i)
    expect(company).toHaveAttribute('aria-invalid', 'true')
    expect(company).toHaveFocus() // first invalid field
  })

  it('marks company and role as required for assistive tech', () => {
    setup()
    expect(screen.getByLabelText(/company/i)).toHaveAttribute('aria-required', 'true')
    expect(screen.getByLabelText(/role/i)).toHaveAttribute('aria-required', 'true')
    expect(screen.getByLabelText(/link/i)).not.toHaveAttribute('aria-required')
  })

  it('clears a field error once the user edits that field', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Add application' }))
    await user.type(screen.getByLabelText(/company/i), 'A')
    expect(screen.queryByText('Company is required')).not.toBeInTheDocument()
    expect(screen.getByText('Role is required')).toBeInTheDocument()
  })

  it('submits a normalised payload when valid', async () => {
    const { user, onSubmit } = setup()
    await user.type(screen.getByLabelText(/company/i), '  Acme  ')
    await user.type(screen.getByLabelText(/role/i), 'SWE Intern')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(onSubmit).toHaveBeenCalledWith({
      company: 'Acme',
      role: 'SWE Intern',
      source: 'Other',
      status: 'Applied',
    })
  })

  it('maps server validation details onto fields', async () => {
    const error = Object.assign(new Error('Validation failed'), {
      status: 400,
      details: [{ field: 'role', message: 'Role rejected by server' }],
    })
    const { user } = setup({ onSubmit: vi.fn().mockRejectedValue(error) })

    await user.type(screen.getByLabelText(/company/i), 'Acme')
    await user.type(screen.getByLabelText(/role/i), 'SWE')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(await screen.findByText('Role rejected by server')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Please fix the highlighted fields.')
    expect(screen.getByRole('button', { name: 'Add application' })).toBeEnabled()
  })

  it('disables submit while saving', async () => {
    let resolve
    const onSubmit = vi.fn(() => new Promise((r) => (resolve = r)))
    const { user } = setup({ onSubmit })

    await user.type(screen.getByLabelText(/company/i), 'Acme')
    await user.type(screen.getByLabelText(/role/i), 'SWE')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    resolve()
  })

  it('blocks a half-filled deadline instead of silently dropping it', async () => {
    const { user, onSubmit } = setup()
    await user.type(screen.getByLabelText(/company/i), 'Acme')
    await user.type(screen.getByLabelText(/role/i), 'SWE')
    // jsdom can't type into datetime-local segments; simulate what Chrome
    // reports for "date entered, time missing": value "" with badInput.
    Object.defineProperty(screen.getByLabelText(/deadline/i), 'validity', {
      value: { badInput: true },
    })
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText(/both a date and a time/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/deadline/i)).toHaveFocus()
  })

  it('closes on Escape', async () => {
    const { user, onClose } = setup()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})
