/**
 * Pure utility functions for fitness tracker business logic and calculations.
 * No store dependencies — all functions take data as parameters.
 */

import type { Routine, WorkoutSession, ExercisePerformance, Exercise, WeeklySummary, ProgressData } from '@/types'

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

const DAY_NAMES: Record<number, string> = {
  0: 'sunday',
  1: 'monday',
  2: 'tuesday',
  3: 'wednesday',
  4: 'thursday',
  5: 'friday',
  6: 'saturday',
}

// ── Date helpers ──────────────────────────────────────────────────────────────

/** Formats a Date as a YYYY-MM-DD string. */
export function toDateString(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Today as a local `YYYY-MM-DD` string. Never derive this from `toISOString()`: that is
 * UTC, so in the evening west of Greenwich it already reads as tomorrow.
 */
export function todayString(): string {
  return toDateString(new Date())
}

/**
 * Returns the Monday of the week containing the given YYYY-MM-DD date string.
 */
export function getWeekStart(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const d = new Date(year!, month! - 1, day!)
  const dow = d.getDay() // 0=Sun
  const diff = dow === 0 ? -6 : 1 - dow
  d.setDate(d.getDate() + diff)
  return toDateString(d)
}

/** Adds n days to a YYYY-MM-DD date string and returns the result. */
export function addDays(dateStr: string, n: number): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const d = new Date(year!, month! - 1, day!)
  d.setDate(d.getDate() + n)
  return toDateString(d)
}

/**
 * ISO-8601 week number (1–53) for a YYYY-MM-DD date — weeks start on Monday, and week 1
 * is the one containing the year's first Thursday. Used to stamp "WK 45" on the log page.
 */
export function getIsoWeek(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number)
  const d = new Date(Date.UTC(year!, month! - 1, day!))
  const dow = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dow)
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1)
  return Math.ceil(((d.getTime() - yearStart) / 86_400_000 + 1) / 7)
}

// ── Weekly Summary ──────────────────────────────────────────────────────

/** Calculates the weekly summary for the week starting on weekStartStr (Monday). */
export function calculateWeeklySummary(
  weekStartStr: string,
  routine: Routine,
  sessions: WorkoutSession[]
): WeeklySummary {
  const dailyBreakdown: WeeklySummary['dailyBreakdown'] = {}
  let totalAssigned = 0
  let totalCompleted = 0

  DAYS.forEach((day, i) => {
    const dateStr = addDays(weekStartStr, i)
    const session = sessions.find((s) => s.date === dateStr)
    const assigned = getPlannedExerciseIds(dateStr, routine, session).length
    const completed = session ? session.exercises.filter((e) => e.completed).length : 0

    dailyBreakdown[day] = { assigned, completed }
    totalAssigned += assigned
    totalCompleted += completed
  })

  const completionPercentage =
    totalAssigned === 0 ? 0 : Math.round((totalCompleted / totalAssigned) * 100)

  const [sy, sm, sd] = weekStartStr.split('-').map(Number)
  const weekEndStr = addDays(weekStartStr, 6)
  const [ey, em, ed] = weekEndStr.split('-').map(Number)

  return {
    weekStartDate: new Date(sy!, sm! - 1, sd!),
    weekEndDate: new Date(ey!, em! - 1, ed!),
    totalAssignedWorkouts: totalAssigned,
    totalCompletedWorkouts: totalCompleted,
    completionPercentage,
    dailyBreakdown,
  }
}

// ── Progress Data Aggregation ──────────────────────────────────────────

/** Returns an array of Monday date strings for all weeks within [startStr, endStr]. */
export function getWeeksInRange(startStr: string, endStr: string): string[] {
  const weeks: string[] = []
  let current = getWeekStart(startStr)
  while (current <= endStr) {
    weeks.push(current)
    current = addDays(current, 7)
  }
  return weeks
}

/** Aggregates progress data for a given exercise over a date range. */
export function aggregateProgressData(
  exerciseId: string,
  exerciseName: string,
  startStr: string,
  endStr: string,
  sessions: WorkoutSession[],
  routine: Routine
): ProgressData {
  const weeks = getWeeksInRange(startStr, endStr)

  const weeklyData = weeks.map((weekStart) => {
    const weekEnd = addDays(weekStart, 6)

    const weekSessions = sessions.filter((s) => s.date >= weekStart && s.date <= weekEnd)
    const completedPerfs = weekSessions
      .flatMap((s) => s.exercises)
      .filter((e) => e.exerciseId === exerciseId && e.completed)

    const averageReps =
      completedPerfs.length > 0
        ? completedPerfs.reduce((sum, e) => sum + (e.actualReps ?? 0), 0) / completedPerfs.length
        : 0

    const timedPerfs = completedPerfs.filter((e) => e.actualSeconds != null)
    const averageSeconds =
      timedPerfs.length > 0 ? timedPerfs.reduce((sum, e) => sum + (e.actualSeconds ?? 0), 0) / timedPerfs.length : 0

    const perfsWithWeight = completedPerfs.filter((e) => e.weight != null)
    const averageWeight =
      perfsWithWeight.length > 0
        ? perfsWithWeight.reduce((sum, e) => sum + (e.weight ?? 0), 0) / perfsWithWeight.length
        : 0

    const completionCount = completedPerfs.length

    const totalAssigned = DAYS.filter((day) =>
      (routine.weeklyAssignments[day] ?? []).includes(exerciseId)
    ).length

    const [wsy, wsm, wsd] = weekStart.split('-').map(Number)

    return {
      weekStartDate: new Date(wsy!, wsm! - 1, wsd!),
      averageReps,
      averageSeconds,
      averageWeight,
      completionCount,
      totalAssigned,
    }
  })

  const [sy, sm, sd] = startStr.split('-').map(Number)
  const [ey, em, ed] = endStr.split('-').map(Number)

  return {
    exerciseId,
    exerciseName,
    timeRange: {
      startDate: new Date(sy!, sm! - 1, sd!),
      endDate: new Date(ey!, em! - 1, ed!),
    },
    weeklyData,
  }
}

// ── Exercise History ──────────────────────────────────────────────────────────

/** A single logged instance of an exercise, with the date it was logged. */
export interface ExerciseHistoryEntry extends ExercisePerformance {
  date: string
}

/**
 * Returns every logged instance of an exercise across all sessions, newest first.
 */
export function getExerciseHistory(exerciseId: string, sessions: WorkoutSession[]): ExerciseHistoryEntry[] {
  return sessions
    .filter((s) => s.exercises.some((e) => e.exerciseId === exerciseId))
    .map((s) => ({ ...s.exercises.find((e) => e.exerciseId === exerciseId)!, date: s.date }))
    .sort((a, b) => b.date.localeCompare(a.date))
}

// ── Session Volume ──────────────────────────────────────────────────────

/**
 * Total training volume (weight × sets × reps, summed across completed working sets) in
 * kilograms. Warm-up sets are excluded entirely. Exercises logged without a weight
 * (bodyweight-only) contribute 0 rather than being excluded, since they still count
 * toward the exercise/rep totals shown alongside volume, just not toward the kg figure.
 */
export function calculateSessionVolume(performances: ExercisePerformance[]): number {
  return performances
    .filter((p) => p.completed && !p.isWarmup)
    .reduce((sum, p) => sum + (p.weight ?? 0) * (p.actualSets ?? 0) * (p.actualReps ?? 0), 0)
}

// ── Streak ──────────────────────────────────────────────────────────────

/**
 * Counts the consecutive-day training streak ending at `todayStr`, walking backward one
 * day at a time. A day with no exercises assigned (a rest day) is skipped without
 * breaking the streak. A day with assigned exercises counts toward the streak only if
 * every one of them was completed; today itself is exempt from that rule (so the streak
 * doesn't drop to 0 the moment the clock rolls over, before today's workout is logged)
 * but every earlier day is not — the first earlier day with an incomplete assignment
 * ends the count.
 */
export function calculateStreak(routine: Routine | null, sessions: WorkoutSession[], todayStr: string): number {
  if (!routine) return 0

  let count = 0
  let cursor = todayStr
  // A day per iteration, capped generously — no realistic streak runs anywhere near this.
  for (let i = 0; i < 3650; i++) {
    const session = sessions.find((s) => s.date === cursor)
    const assigned = getPlannedExerciseIds(cursor, routine, session)
    if (assigned.length === 0) {
      cursor = addDays(cursor, -1)
      continue
    }

    const allCompleted = assigned.every((id) => session?.exercises.some((e) => e.exerciseId === id && e.completed))

    if (allCompleted) {
      count += 1
    } else if (cursor !== todayStr) {
      break
    }
    cursor = addDays(cursor, -1)
  }

  return count
}

// ── Daily Checklist ─────────────────────────────────────────────────────

/** Returns the lowercase day name (e.g. 'monday') for a YYYY-MM-DD date string. */
export function getDayOfWeek(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const d = new Date(year!, month! - 1, day!)
  return DAY_NAMES[d.getDay()] ?? 'monday'
}

/** Returns the exercise IDs assigned to the day of week for the given date. */
export function getExercisesForDate(dateStr: string, routine: Routine): string[] {
  const day = getDayOfWeek(dateStr)
  return routine.weeklyAssignments[day] ?? []
}

/**
 * Returns the exercise IDs planned for a specific date: the session's own
 * `plannedExerciseIds` when that date was overridden (a different routine was done that
 * day), otherwise whatever the routine schedules for its weekday. Pass the routine in
 * resolved form (see `resolveRoutine`) so assigned templates are included.
 */
export function getPlannedExerciseIds(
  dateStr: string,
  routine: Routine | null,
  session: WorkoutSession | undefined
): string[] {
  return session?.plannedExerciseIds ?? (routine ? getExercisesForDate(dateStr, routine) : [])
}

/** Finds the workout session matching the given date string, or undefined. */
export function getSessionForDate(dateStr: string, sessions: WorkoutSession[]): WorkoutSession | undefined {
  return sessions.find((s) => s.date === dateStr)
}

/** Merges routine assignments with session performance data for a given date. */
export function mergeRoutineWithSession(
  dateStr: string,
  routine: Routine,
  sessions: WorkoutSession[],
  exercises: Exercise[]
): Array<{ exercise: Exercise; performance: ExercisePerformance | undefined; completed: boolean }> {
  const session = getSessionForDate(dateStr, sessions)
  const exerciseIds = getPlannedExerciseIds(dateStr, routine, session)

  return exerciseIds
    .map((id) => {
      const exercise = exercises.find((e) => e.id === id)
      if (!exercise) return null
      const performance = session?.exercises.find((p) => p.exerciseId === id)
      return {
        exercise,
        performance,
        completed: performance?.completed ?? false,
      }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
}
