import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from './ToastProvider'
import { useToast } from './toastContext'

function Trigger() {
  const toast = useToast()
  return (
    <>
      <button type="button" onClick={() => toast.success('Added Acme')}>
        ok
      </button>
      <button type="button" onClick={() => toast.error('Could not delete Globex')}>
        fail
      </button>
    </>
  )
}

const setup = () => {
  render(
    <ToastProvider>
      <Trigger />
    </ToastProvider>,
  )
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('ToastProvider', () => {
  it('announces each new toast on its own, without re-reading older ones', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'ok' }))
    fireEvent.click(screen.getByRole('button', { name: 'fail' }))

    const region = screen.getByText('Added Acme').closest('[aria-live]')
    expect(region).toHaveAttribute('aria-live', 'polite')
    // aria-atomic="true" would make screen readers read the whole region
    // (every visible toast) each time one is added.
    expect(region).not.toHaveAttribute('aria-atomic', 'true')
    // Nested live regions (role="status" inside aria-live) can double-announce.
    expect(region.querySelectorAll('[role="status"], [role="alert"], [aria-live]')).toHaveLength(0)
    expect(screen.getByText('Could not delete Globex')).toBeInTheDocument()
  })

  it('dismisses a toast after 4 seconds or when its close button is pressed', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'ok' }))
    fireEvent.click(screen.getByRole('button', { name: 'fail' }))

    fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss notification' })[1])
    expect(screen.queryByText('Could not delete Globex')).not.toBeInTheDocument()
    expect(screen.getByText('Added Acme')).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(4000))
    expect(screen.queryByText('Added Acme')).not.toBeInTheDocument()
  })
})
