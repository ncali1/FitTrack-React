import { describe, it, expect, beforeEach, vi } from 'vitest'
import { applyStarterProgram, isEmptyProgram, uniqueName } from './starterProgram'
import { STARTER_PROGRAMS } from '@/data/starterPrograms'
import { useExercisesStore } from '@/stores/exercises'
import { useRoutineStore } from '@/stores/routine'
import { useWorkoutTemplatesStore } from '@/stores/workoutTemplates'
import { createMockRoutine } from '@/tests/factories'

vi.mock('@/services/storage', () => ({
  storageService: {
    saveExercise: vi.fn(async () => {}),
    saveWorkoutTemplate: vi.fn(async () => {}),
    saveRoutine: vi.fn(async () => {}),
    deleteRoutine: vi.fn(async () => {}),
  },
}))

const INITIAL_EXERCISES = useExercisesStore.getState()
const INITIAL_ROUTINE = useRoutineStore.getState()
const INITIAL_TEMPLATES = useWorkoutTemplatesStore.getState()

const fullBody = STARTER_PROGRAMS.find((p) => p.id === 'full-body-3')!

describe('uniqueName', () => {
  it('numbers a clashing name, ignoring case', () => {
    expect(uniqueName('Push', [])).toBe('Push')
    expect(uniqueName('Push', ['push'])).toBe('Push 2')
    expect(uniqueName('Push', ['Push', 'Push 2'])).toBe('Push 3')
  })
})

describe('isEmptyProgram', () => {
  it('is true only when no day has exercises or routines', () => {
    expect(isEmptyProgram(createMockRoutine())).toBe(true)
    const withRoutine = createMockRoutine({ weeklyTemplates: { monday: ['t1'] } })
    expect(isEmptyProgram(withRoutine)).toBe(false)
  })
})

describe('applyStarterProgram', () => {
  beforeEach(() => {
    useExercisesStore.setState(INITIAL_EXERCISES, true)
    useRoutineStore.setState(INITIAL_ROUTINE, true)
    useWorkoutTemplatesStore.setState(INITIAL_TEMPLATES, true)
  })

  it('creates the routines and an active weekly plan that schedules them', async () => {
    useRoutineStore.setState({ routines: [createMockRoutine({ name: 'My Program' })] })

    const program = await applyStarterProgram(fullBody)

    const templates = useWorkoutTemplatesStore.getState().templates
    expect(templates.map((t) => t.name)).toEqual(['Full Body A', 'Full Body B'])
    const [a, b] = templates
    expect(program).toMatchObject({ name: 'Full Body 3×', isActive: true })
    expect(program.weeklyTemplates).toMatchObject({ monday: [a!.id], wednesday: [b!.id], friday: [a!.id] })

    // The untouched empty starting plan is tidied away.
    expect(useRoutineStore.getState().routines.map((r) => r.name)).toEqual(['Full Body 3×'])
  })

  it('reuses exercises the user already has, and creates shared ones once', async () => {
    useRoutineStore.setState({ routines: [createMockRoutine()] })
    const existing = await useExercisesStore.getState().createExercise('Back Squat', 5, 5, ['Legs'])

    await applyStarterProgram(fullBody)

    const exercises = useExercisesStore.getState().exercises
    expect(exercises.filter((e) => e.name === 'Back Squat')).toHaveLength(1)
    expect(useWorkoutTemplatesStore.getState().templates[0]!.exerciseIds[0]).toBe(existing.id)
    // Plank is a timed hold in the library, and arrives that way.
    expect(exercises.find((e) => e.name === 'Plank')?.targetSeconds).toBe(45)
  })

  it('keeps a plan the user built and numbers clashing names', async () => {
    const theirs = createMockRoutine({ name: 'Full Body 3×', weeklyTemplates: { monday: ['x'] } })
    useRoutineStore.setState({ routines: [theirs] })
    await useWorkoutTemplatesStore.getState().createTemplate('Full Body A')

    const program = await applyStarterProgram(fullBody)

    expect(program.name).toBe('Full Body 3× 2')
    expect(useRoutineStore.getState().routines.find((r) => r.id === theirs.id)?.isActive).toBe(false)
    expect(useWorkoutTemplatesStore.getState().templates.map((t) => t.name)).toEqual([
      'Full Body A',
      'Full Body A 2',
      'Full Body B',
    ])
  })
})
