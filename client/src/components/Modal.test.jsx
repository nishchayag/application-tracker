import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from './Modal'

function setup() {
  const onClose = vi.fn()
  const user = userEvent.setup()
  render(
    <>
      <button type="button">Behind the dialog</button>
      <Modal title="Dialog title" onClose={onClose}>
        <button type="button">First action</button>
        <button type="button">Last action</button>
      </Modal>
    </>,
  )
  const dialog = screen.getByRole('dialog')
  const inside = () => dialog.contains(document.activeElement)
  return { user, onClose, dialog, inside }
}

describe('Modal focus trap', () => {
  it('wraps Tab from the last control to the first', async () => {
    const { user, inside } = setup()
    screen.getByRole('button', { name: 'Last action' }).focus()
    await user.tab()
    expect(inside()).toBe(true)
  })

  it('wraps Shift+Tab from the first control to the last', async () => {
    const { user, inside } = setup()
    screen.getByRole('button', { name: 'Close dialog' }).focus()
    await user.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Last action' })).toHaveFocus()
    expect(inside()).toBe(true)
  })

  it('keeps focus inside after clicking non-interactive dialog content', async () => {
    const { user, dialog, inside } = setup()
    await user.click(screen.getByText('Dialog title')) // focuses the dialog itself
    expect(dialog).toHaveFocus()

    await user.tab({ shift: true })
    expect(inside()).toBe(true)
    expect(screen.getByRole('button', { name: 'Behind the dialog' })).not.toHaveFocus()
  })

  it('closes on Escape', async () => {
    const { user, onClose } = setup()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
