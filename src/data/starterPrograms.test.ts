import { describe, it, expect } from 'vitest'
import { STARTER_PROGRAMS } from './starterPrograms'
import { WORKOUT_LIBRARY } from './workoutLibrary'

describe('STARTER_PROGRAMS', () => {
  it.each(STARTER_PROGRAMS.map((p) => [p.name, p] as const))('%s only uses built-in exercises', (_, program) => {
    for (const routine of program.routines) {
      for (const id of routine.exerciseIds) {
        expect(WORKOUT_LIBRARY.some((w) => w.id === id), `${routine.name}: ${id}`).toBe(true)
      }
    }
  })

  it.each(STARTER_PROGRAMS.map((p) => [p.name, p] as const))('%s schedules every routine, and only real ones', (_, program) => {
    const scheduled = new Set(Object.values(program.schedule))
    program.routines.forEach((_, i) => expect(scheduled.has(i)).toBe(true))
    for (const index of scheduled) expect(program.routines[index!]).toBeDefined()
  })

  it('has unique ids', () => {
    expect(new Set(STARTER_PROGRAMS.map((p) => p.id)).size).toBe(STARTER_PROGRAMS.length)
  })
})
