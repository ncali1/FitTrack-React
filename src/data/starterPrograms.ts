import type { DayOfWeek } from '@/types'

/** One routine in a starter program: a name and built-in Library exercise ids, in order. */
export interface StarterRoutine {
  name: string
  /** `LibraryWorkout.id`s from `workoutLibrary.ts`. */
  exerciseIds: string[]
}

/**
 * A ready-made week someone can start from instead of building a plan by hand. Applying it
 * (see `utils/starterProgram.ts`) creates its routines and a new weekly program from them.
 * Everything here uses the built-in Library so the exercises arrive with figures and targets.
 */
export interface StarterProgram {
  id: string
  name: string
  /** One line on who it suits, shown in the picker. */
  summary: string
  /** What it needs: shown so a home trainee doesn't pick a barbell program. */
  equipment: string
  routines: StarterRoutine[]
  /** Which routine (by index into `routines`) runs on each training day. */
  schedule: Partial<Record<DayOfWeek, number>>
}

export const STARTER_PROGRAMS: StarterProgram[] = [
  {
    id: 'full-body-3',
    name: 'Full Body 3×',
    summary: 'Three whole-body sessions a week. The best place to start.',
    equipment: 'Barbell, cable machine',
    routines: [
      {
        name: 'Full Body A',
        exerciseIds: ['back-squat', 'barbell-bench-press', 'bent-over-row', 'plank'],
      },
      {
        name: 'Full Body B',
        exerciseIds: ['deadlift', 'overhead-press', 'lat-pulldown', 'walking-lunge', 'side-plank'],
      },
    ],
    schedule: { monday: 0, wednesday: 1, friday: 0 },
  },
  {
    id: 'upper-lower-4',
    name: 'Upper / Lower 4×',
    summary: 'Four days, each half of the body twice a week. For steady progress.',
    equipment: 'Full gym',
    routines: [
      {
        name: 'Upper A',
        exerciseIds: ['barbell-bench-press', 'bent-over-row', 'overhead-press', 'lat-pulldown', 'barbell-curl', 'tricep-pushdown'],
      },
      {
        name: 'Lower A',
        exerciseIds: ['back-squat', 'romanian-deadlift', 'leg-press', 'leg-curl', 'standing-calf-raise', 'plank'],
      },
      {
        name: 'Upper B',
        exerciseIds: [
          'incline-dumbbell-press',
          'pull-up',
          'dumbbell-shoulder-press',
          'seated-cable-row',
          'hammer-curl',
          'skull-crusher',
        ],
      },
      {
        name: 'Lower B',
        exerciseIds: ['deadlift', 'bulgarian-split-squat', 'leg-extension', 'hip-thrust', 'seated-calf-raise', 'hanging-leg-raise'],
      },
    ],
    schedule: { monday: 0, tuesday: 1, thursday: 2, friday: 3 },
  },
  {
    id: 'push-pull-legs-6',
    name: 'Push / Pull / Legs 6×',
    summary: 'Six days, each muscle trained twice a week. For experienced lifters.',
    equipment: 'Full gym',
    routines: [
      {
        name: 'Push',
        exerciseIds: [
          'barbell-bench-press',
          'overhead-press',
          'incline-dumbbell-press',
          'lateral-raise',
          'tricep-pushdown',
          'overhead-tricep-extension',
        ],
      },
      {
        name: 'Pull',
        exerciseIds: ['pull-up', 'bent-over-row', 'seated-cable-row', 'face-pull', 'barbell-curl', 'hammer-curl'],
      },
      {
        name: 'Legs',
        exerciseIds: ['back-squat', 'romanian-deadlift', 'leg-press', 'leg-curl', 'standing-calf-raise', 'plank'],
      },
    ],
    schedule: { monday: 0, tuesday: 1, wednesday: 2, thursday: 0, friday: 1, saturday: 2 },
  },
  {
    id: 'bodyweight-3',
    name: 'Bodyweight at Home 3×',
    summary: 'Three sessions with no equipment, anywhere with floor space.',
    equipment: 'None',
    routines: [
      {
        name: 'Home Full Body',
        exerciseIds: ['push-up', 'walking-lunge', 'glute-bridge', 'plank', 'side-plank', 'dead-bug'],
      },
    ],
    schedule: { monday: 0, wednesday: 0, friday: 0 },
  },
]
