import type { ExercisePerformance } from '@/types'
import { formatDuration, formatTarget } from '@/utils/exerciseTarget'
import { useSettingsStore } from '@/stores/settings'
import { formatWeight } from '@/utils/units'

export interface ChecklistItem {
  exerciseId: string
  exerciseName: string
  targetSets: number
  targetReps: number
  targetSeconds?: number
  targetMuscleGroups: string[]
  notes?: string
  completed: boolean
  performance?: ExercisePerformance
  /** True when this logged performance currently holds the exercise's all-time max weight. */
  isWeightPR?: boolean
  /** True when this logged performance currently holds the exercise's all-time max reps. */
  isRepsPR?: boolean
  isTimePR?: boolean
}

/**
 * Renders a list of ChecklistItem rows, each showing the exercise name, targets,
 * completion state, and logged performance summary (weight shown in the user's
 * preferred unit).
 *
 * Open ruled rows, not cards: a done exercise is stamped in yellow (`mark`: tick and number)
 * with its name dimmed rather than struck through, which stays readable in condensed caps;
 * the first one still to do is the current one, lit with a zone tint and a zone-coloured
 * number, so the eye lands on what's next.
 */
export function ChecklistItems({
  items,
  onToggle,
}: {
  items: ChecklistItem[]
  onToggle: (exerciseId: string, completed: boolean) => void
}) {
  const weightUnit = useSettingsStore((s) => s.weightUnit)

  if (items.length === 0) {
    return <div className="text-center py-10 text-ink-muted text-sm">No exercises assigned for this day.</div>
  }

  const currentIndex = items.findIndex((item) => !item.completed)

  return (
    <ol className="list-ruled">
      {items.map((item, index) => {
        const isCurrent = index === currentIndex
        return (
          <li
            key={item.exerciseId}
            className={`relative flex items-start gap-3 py-4 -mx-3 px-3 transition-colors duration-200 ${isCurrent ? 'bg-zone/10' : ''}`}
          >
            <span
              className={`num text-sm w-7 pt-1.5 text-right flex-none ${
                item.completed ? 'text-mark-500' : isCurrent ? 'text-zone' : 'text-ink-faint'
              }`}
            >
              {String(index + 1).padStart(2, '0')}
            </span>
            {/* Checkbox */}
            <button
              id={`exercise-${item.exerciseId}`}
              type="button"
              role="checkbox"
              aria-checked={item.completed}
              onClick={() => onToggle(item.exerciseId, !item.completed)}
              className={
                item.completed
                  ? 'order-last w-11 h-11 rounded-sm border-2 flex items-center justify-center flex-shrink-0 transition-colors bg-mark-500 border-mark-500 text-canvas-950'
                  : `order-last w-11 h-11 rounded-sm border-2 flex items-center justify-center flex-shrink-0 transition-colors hover:border-ink ${isCurrent ? 'border-ink-muted' : 'border-surface-border'}`
              }
            >
              {item.completed && (
                <svg
                  key={item.performance?.timestamp ?? 'checked'}
                  viewBox="0 0 24 24"
                  width="22"
                  height="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  className="animate-check-bounce"
                >
                  <path d="m5 12 5 5L19 8" />
                </svg>
              )}
            </button>

            {/* Exercise info */}
            <label
              htmlFor={`exercise-${item.exerciseId}`}
              className="flex-1 min-w-0 cursor-pointer"
              onClick={() => onToggle(item.exerciseId, !item.completed)}
            >
              <span
                className={`display block text-2xl text-balance transition-colors ${
                  item.completed ? 'text-ink-muted' : 'text-ink'
                }`}
              >
                {item.exerciseName}
              </span>
              <div className="text-xs text-ink-muted mt-1.5">
                <span className="num text-sm text-ink">
                  {formatTarget(item)}
                </span>
                {item.targetMuscleGroups.length > 0 && <span className="ml-1">· {item.targetMuscleGroups.join(', ')}</span>}
              </div>
              {item.notes && <div className="text-xs text-ink-faint mt-1 line-clamp-1">{item.notes}</div>}
              {/* Logged performance summary */}
              {item.completed && item.performance && (
                <div className="text-xs text-mark-500 mt-2 flex items-center gap-1.5 flex-wrap">
                  <span className="num">
                    {item.performance.actualSeconds != null
                      ? `${item.performance.actualSets} sets × ${formatDuration(item.performance.actualSeconds)} hold`
                      : `${item.performance.actualSets} sets × ${item.performance.actualReps} reps`}
                    {item.performance.weight != null && (
                      <> @ {formatWeight(item.performance.weight, weightUnit)}{weightUnit}</>
                    )}{' '}
                    · {item.performance.difficultyLevel}
                    {item.performance.rpe != null && <> · RPE {item.performance.rpe}</>}
                  </span>
                  {(item.isWeightPR || item.isRepsPR || item.isTimePR) && <span className="badge-mark">PR</span>}
                  {item.performance.isWarmup && <span className="badge-muted">Warm-up</span>}
                </div>
              )}
            </label>
          </li>
        )
      })}
    </ol>
  )
}
