/**
 * End-to-end tests for logging a timed exercise: the hold timer fills in the seconds, the
 * form logs seconds instead of reps, and the cue fires once the target is reached.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PerformanceForm } from './PerformanceForm'
import { playCue } from '@/services/restAlert'

vi.mock('@/services/restAlert', () => ({ playCue: vi.fn(), primeCue: vi.fn() }))

const renderPlank = (onSubmit = vi.fn()) => {
  render(
    <PerformanceForm
      exerciseId="plank"
      exerciseName="Plank"
      targetSets={3}
      targetReps={1}
      targetSeconds={45}
      onSubmit={onSubmit}
      inline
    />
  )
  return onSubmit
}

describe('E2E: logging a timed hold', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.mocked(playCue).mockClear()
  })
  afterEach(() => vi.useRealTimers())

  it('shows the target as a hold and asks for seconds instead of reps', () => {
    renderPlank()
    expect(screen.getByText('3×45s')).toBeTruthy()
    expect(screen.getByLabelText(/seconds per set/i)).toBeTruthy()
    expect(screen.queryByLabelText(/actual reps/i)).toBeNull()
  })

  it('times a hold, cues at the target, and logs the seconds held', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const onSubmit = renderPlank()

    await user.click(screen.getByRole('button', { name: /start hold/i }))
    act(() => vi.advanceTimersByTime(30_000))
    expect(screen.getByRole('timer', { name: /hold time/i }).textContent).toBe('0:30')
    expect(playCue).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(17_000))
    expect(playCue).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: /stop hold/i }))
    expect(screen.getByLabelText(/seconds per set/i)).toHaveValue(47)

    await user.type(screen.getByLabelText(/actual sets/i), '3')
    await user.click(screen.getByLabelText('Moderate'))
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    const logged = onSubmit.mock.calls[0]![0]
    expect(logged).toMatchObject({ completed: true, actualSets: 3, actualSeconds: 47 })
    expect(logged.actualReps).toBeUndefined()
  })

  it('accepts a typed hold time without using the timer', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const onSubmit = renderPlank()

    await user.type(screen.getByLabelText(/actual sets/i), '2')
    await user.type(screen.getByLabelText(/seconds per set/i), '60')
    await user.click(screen.getByLabelText('Hard'))
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    expect(onSubmit.mock.calls[0]![0]).toMatchObject({ actualSets: 2, actualSeconds: 60 })
  })
})
