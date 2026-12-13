/**
 * Formatting for an exercise's target and a logged performance, so rep-based and timed
 * exercises read the same way everywhere ("3×10", "3×45s") without each screen branching.
 */
import type { Exercise, ExercisePerformance } from '@/types'

type Target = Pick<Exercise, 'targetSets' | 'targetReps' | 'targetSeconds'>

/** Whether an exercise is done as timed holds rather than reps. */
export function isTimed(exercise: Pick<Exercise, 'targetSeconds'>): boolean {
  return exercise.targetSeconds != null && exercise.targetSeconds > 0
}

/** A hold length for display: "45s" under a minute, "1:30" from a minute up. */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds))
  if (seconds < 60) return `${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

/** A running clock for the hold timer: always "m:ss", so the width doesn't jump at a minute. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** The per-set amount on its own: "10" for reps, "45s" for a hold. */
export function formatPerSetTarget(exercise: Target): string {
  return isTimed(exercise) ? formatDuration(exercise.targetSeconds!) : String(exercise.targetReps)
}

/** Sets and per-set amount, e.g. "3×10" or "3×45s". */
export function formatTarget(exercise: Target, separator = '×'): string {
  return `${exercise.targetSets}${separator}${formatPerSetTarget(exercise)}`
}

/** A logged entry's sets and reps or hold, e.g. "3 × 10" or "3 × 45s"; null if not logged. */
export function formatLoggedSets(performance: Pick<ExercisePerformance, 'actualSets' | 'actualReps' | 'actualSeconds'>): string | null {
  if (performance.actualSets == null) return null
  if (performance.actualSeconds != null) return `${performance.actualSets} × ${formatDuration(performance.actualSeconds)}`
  if (performance.actualReps != null) return `${performance.actualSets} × ${performance.actualReps}`
  return null
}
