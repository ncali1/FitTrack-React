/** End-to-end tests for choosing between reps and a timed hold when creating an exercise. */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ExerciseForm } from './ExerciseForm'
import { useExercisesStore } from '@/stores/exercises'

vi.mock('@/services/storage', () => ({
  storageService: { saveExercise: vi.fn(async () => {}) },
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const INITIAL = useExercisesStore.getState()

describe('E2E: ExerciseForm reps or time', () => {
  beforeEach(() => useExercisesStore.setState(INITIAL, true))

  it('creates a timed exercise with a target hold', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<ExerciseForm onSubmit={onSubmit} onCancel={() => {}} />)

    await user.type(screen.getByLabelText(/exercise name/i), 'Wall Sit')
    await user.click(screen.getByRole('button', { name: 'Time' }))
    expect(screen.queryByLabelText(/target reps/i)).toBeNull()

    const seconds = screen.getByLabelText(/target seconds/i)
    await user.clear(seconds)
    await user.type(seconds, '60')
    await user.click(screen.getByLabelText('Legs'))
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    expect(onSubmit).toHaveBeenCalled()
    const [created] = useExercisesStore.getState().exercises
    expect(created).toMatchObject({ name: 'Wall Sit', targetSeconds: 60 })
  })

  it('creates a rep-based exercise by default', async () => {
    const user = userEvent.setup()
    render(<ExerciseForm onSubmit={() => {}} onCancel={() => {}} />)

    expect(screen.getByRole('button', { name: 'Reps' })).toHaveAttribute('aria-pressed', 'true')
    await user.type(screen.getByLabelText(/exercise name/i), 'Squat')
    await user.click(screen.getByLabelText('Legs'))
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    expect(useExercisesStore.getState().exercises[0]!.targetSeconds).toBeUndefined()
  })
})
