import { useRoutineStore, selectRoutineForDay } from '@/stores/routine'
import { useExercisesStore } from '@/stores/exercises'
import type { DayOfWeek } from '@/types'

const DAYS: DayOfWeek[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

/**
 * Renders a 7-day grid of the weekly routine. Each day is an open block under a hairline
 * showing its assigned exercises; the selected day's rule turns heavy and green.
 */
export function WeeklyGrid({
  selectedDay,
  onSelectDay,
}: {
  selectedDay: string
  onSelectDay: (day: string) => void
}) {
  const routines = useRoutineStore((s) => s.routines)
  const exercises = useExercisesStore((s) => s.exercises)

  const getExerciseName = (exerciseId: string) =>
    exercises.find((e) => e.id === exerciseId)?.name || 'Unknown Exercise'

  return (
    <div>
      <h2 className="section-title mb-4">Weekly Routine</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-5">
        {DAYS.map((day) => {
          const dayExercises = selectRoutineForDay(routines, day)
          const active = selectedDay === day
          return (
            <div
              key={day}
              onClick={() => onSelectDay(day)}
              className={`py-4 cursor-pointer transition-colors duration-150 active:bg-surface-hover ${
                active ? 'border-t-2 border-accent-500' : 'border-t border-surface-border'
              }`}
            >
              <h3 className="display text-xl mb-3 text-ink flex items-center justify-between">
                {day}
                {dayExercises.length > 0 && (
                  <span className={`w-2 h-2 rounded-sm ${active ? 'bg-accent-500' : 'bg-mark-500'}`} />
                )}
              </h3>

              {dayExercises.length === 0 ? (
                <div className="text-ink-faint text-sm">No exercises assigned</div>
              ) : (
                <ul className="space-y-1">
                  {dayExercises.map((exerciseId) => (
                    <li key={exerciseId} className="text-sm text-ink-muted truncate">
                      {getExerciseName(exerciseId)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
