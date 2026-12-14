import { useRoutineStore } from '@/stores/routine'
import { useWorkoutTemplatesStore } from '@/stores/workoutTemplates'
import { WORKOUT_LIBRARY } from '@/data/workoutLibrary'
import type { StarterProgram } from '@/data/starterPrograms'
import { ensureExerciseFromLibrary } from '@/utils/libraryExercise'
import type { Routine } from '@/types'

/** `name`, or `name 2`, `name 3`… — the first one not already in `taken` (case-insensitive). */
export function uniqueName(name: string, taken: string[]): string {
  const used = new Set(taken.map((t) => t.toLowerCase()))
  if (!used.has(name.toLowerCase())) return name
  let n = 2
  while (used.has(`${name} ${n}`.toLowerCase())) n++
  return `${name} ${n}`
}

/** True when a program schedules nothing on any day: no exercises and no routines. */
export function isEmptyProgram(program: Routine): boolean {
  const days = [...Object.values(program.weeklyAssignments), ...Object.values(program.weeklyTemplates ?? {})]
  return days.every((ids) => ids.length === 0)
}

/**
 * Sets up a starter program for the user: its exercises (reusing any they already have,
 * by name), its routines, and a new weekly program scheduling them, which becomes the
 * active one. Nothing the user made is changed — names that clash get a number — except
 * that an empty untouched plan they never used is removed, so a new user isn't left with
 * a blank "My Program" next to the one they picked.
 */
export async function applyStarterProgram(starter: StarterProgram): Promise<Routine> {
  const previousPrograms = useRoutineStore.getState().routines
  const leftoverEmpty =
    previousPrograms.length === 1 && isEmptyProgram(previousPrograms[0]!) ? previousPrograms[0]! : null

  const templateIds: string[] = []
  for (const routine of starter.routines) {
    const exerciseIds: string[] = []
    // One at a time: each created exercise must be in the store before the next lookup,
    // or two routines sharing an exercise would each create a copy.
    for (const libraryId of routine.exerciseIds) {
      const workout = WORKOUT_LIBRARY.find((w) => w.id === libraryId)
      if (!workout) throw new Error(`Unknown library exercise: ${libraryId}`)
      exerciseIds.push((await ensureExerciseFromLibrary(workout)).id)
    }
    const { templates, createTemplate } = useWorkoutTemplatesStore.getState()
    const template = await createTemplate(
      uniqueName(
        routine.name,
        templates.map((t) => t.name)
      ),
      exerciseIds
    )
    templateIds.push(template.id)
  }

  const { routines, createRoutine, setActiveRoutine, assignTemplate, deleteRoutine } = useRoutineStore.getState()
  const program = await createRoutine(
    uniqueName(
      starter.name,
      routines.filter((r) => r.id !== leftoverEmpty?.id).map((r) => r.name)
    )
  )
  await setActiveRoutine(program.id)
  for (const [day, routineIndex] of Object.entries(starter.schedule)) {
    await assignTemplate(day, templateIds[routineIndex]!)
  }

  if (leftoverEmpty) {
    try {
      await deleteRoutine(leftoverEmpty.id)
    } catch (err) {
      // Only tidying up: the new program is already in place.
      console.error('Failed to remove the empty starting plan:', err)
    }
  }

  return useRoutineStore.getState().routines.find((r) => r.id === program.id) ?? program
}
