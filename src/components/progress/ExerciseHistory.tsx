import { useMemo } from 'react'
import { formatLoggedSets } from '@/utils/exerciseTarget'
import { useWorkoutSessionsStore } from '@/stores/workoutSessions'
import { useSettingsStore } from '@/stores/settings'
import { calculatePersonalRecord } from '@/utils/personalRecords'
import { formatWeight } from '@/utils/units'
import { ClipboardList } from 'lucide-react'

/** Formats a YYYY-MM-DD string as a short readable date, e.g. "Jan 6, 2026". */
function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const d = new Date(year!, month! - 1, day!)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/**
 * Displays every logged instance of one exercise, newest first — date, sets, reps or hold,
 * weight, and difficulty — as a raw chronological list rather than the aggregated
 * weekly charts shown elsewhere in Progress. Sets × reps and weight are plain mono figures
 * (not tags) so the column reads at a glance; rows that match the exercise's all-time
 * personal record are flagged with a yellow PR badge.
 */
export function ExerciseHistory({ exerciseId }: { exerciseId: string }) {
  const weightUnit = useSettingsStore((s) => s.weightUnit)

  // getCachedExerciseHistory is memoized (same reference on a cache hit), so it's safe
  // to call inside the selector directly. calculatePersonalRecord is NOT memoized — it
  // builds a fresh object every call — so calling *that* inside a selector would make
  // useSyncExternalStore see a "changed" value on every read and loop forever. Derive it
  // from the raw `sessions` array instead, as an ordinary memoized render-body value.
  const history = useWorkoutSessionsStore((s) => s.getCachedExerciseHistory(exerciseId))
  const sessions = useWorkoutSessionsStore((s) => s.sessions)
  const record = useMemo(() => {
    const performances = sessions.flatMap((s) => s.exercises).filter((e) => e.exerciseId === exerciseId)
    return calculatePersonalRecord(performances)
  }, [sessions, exerciseId])

  const isPersonalRecord = (entry: {
    weight?: number
    actualReps?: number
    actualSeconds?: number
    isWarmup?: boolean
  }): boolean => {
    if (entry.isWarmup) return false
    const isWeightPR = entry.weight !== undefined && entry.weight === record.maxWeight
    const isRepsPR = entry.actualReps !== undefined && entry.actualReps === record.maxReps
    const isTimePR = entry.actualSeconds !== undefined && entry.actualSeconds === record.maxSeconds
    return isWeightPR || isRepsPR || isTimePR
  }

  return (
    <div className="pt-2">
      <h3 className="display text-lg text-ink mb-3">History</h3>

      {history.length === 0 ? (
        <div className="border-t border-surface-border pt-6 pb-2 flex items-start gap-4">
          <ClipboardList size={36} strokeWidth={1.25} className="text-zone flex-none" aria-hidden="true" />
          <p className="text-ink-muted text-sm max-w-[28ch]">No history logged yet for this exercise.</p>
        </div>
      ) : (
        <ul className="list-ruled">
          {history.map((entry, i) => (
            <li key={`${entry.date}-${i}`} className="py-3 flex items-center justify-between gap-x-3 gap-y-2 flex-wrap">
              <div className="min-w-28">
                <p className="eyebrow !text-ink">{formatDate(entry.date)}</p>
                {!entry.completed && <p className="text-xs text-ink-faint mt-1">Not completed</p>}
              </div>

              <div className="flex items-center gap-2.5 flex-wrap justify-end">
                {formatLoggedSets(entry) && (
                  <span className="num text-base font-semibold text-ink">{formatLoggedSets(entry)}</span>
                )}
                {entry.weight != null && (
                  <span className="num text-base font-semibold text-ink">
                    {formatWeight(entry.weight, weightUnit)}{weightUnit}
                  </span>
                )}
                {/* Difficulty is a word, not a signal: yellow is kept for PRs and red for errors. */}
                {entry.difficultyLevel && <span className="badge-muted">{entry.difficultyLevel}</span>}
                {entry.rpe != null && <span className="badge-muted">RPE {entry.rpe}</span>}
                {entry.isWarmup && <span className="badge-muted">Warm-up</span>}
                {isPersonalRecord(entry) && <span className="badge-mark">PR</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
