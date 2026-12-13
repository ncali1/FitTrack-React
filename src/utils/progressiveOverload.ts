/**
 * Suggests the next set's weight/reps/sets from an exercise's most recent completed
 * performance, using a simple, conservative progressive-overload heuristic: if the last
 * attempt felt easy, nudge the weight up a little; otherwise, repeat it. This never
 * suggests a heavier weight after a "hard" or unrated set — only "easy" earns an
 * increase, which keeps the suggestion safe to take at face value. Timed holds follow the
 * same rule, adding a few seconds instead of weight.
 */
import type { ExercisePerformance } from '@/types'

/** kg added when the last set was rated "easy" — a conservative, commonly-used increment. */
const EASY_INCREMENT_KG = 2.5
/** Seconds added to a hold that felt easy: small enough to be reachable next time. */
const EASY_INCREMENT_SECONDS = 5

export interface PerformanceSuggestion {
  weight?: number
  /** Set for rep-based exercises. */
  actualReps?: number
  /** Set instead of `actualReps` when the last entry was a timed hold. */
  actualSeconds?: number
  actualSets: number
  /** Short, human-readable rationale shown alongside the suggestion. */
  note: string
}

/**
 * Builds a suggestion from an exercise's performance history, newest first (the shape
 * `getExerciseHistory` already returns). Returns `null` when there's no completed prior
 * performance to base a suggestion on.
 */
export function suggestNextPerformance(history: ExercisePerformance[]): PerformanceSuggestion | null {
  const last = history.find((p) => p.completed && !p.isWarmup)
  if (!last || last.actualSets == null) return null

  if (last.actualSeconds != null) {
    const easy = last.difficultyLevel === 'easy'
    return {
      weight: last.weight,
      actualSeconds: easy ? last.actualSeconds + EASY_INCREMENT_SECONDS : last.actualSeconds,
      actualSets: last.actualSets,
      note: easy ? 'Last time felt easy — try holding a little longer.' : 'Matching your last hold.',
    }
  }

  if (last.actualReps == null) return null

  if (last.difficultyLevel === 'easy' && typeof last.weight === 'number') {
    return {
      weight: last.weight + EASY_INCREMENT_KG,
      actualReps: last.actualReps,
      actualSets: last.actualSets,
      note: 'Last time felt easy — try a bit more weight.',
    }
  }

  return {
    weight: last.weight,
    actualReps: last.actualReps,
    actualSets: last.actualSets,
    note: 'Matching your last logged set.',
  }
}
