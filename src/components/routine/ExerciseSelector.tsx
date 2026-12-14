import { useState } from 'react'
import { formatTarget } from '@/utils/exerciseTarget'
import type { ChangeEvent } from 'react'
import { useExercisesStore } from '@/stores/exercises'

/**
 * Displays a dropdown of exercises not yet assigned to the current day and a list of
 * already-selected exercises.
 */
export function ExerciseSelector({
  day,
  selectedExercises,
  onAddExercise,
  onRemoveExercise,
}: {
  day: string
  selectedExercises: string[]
  onAddExercise: (exerciseId: string) => void
  onRemoveExercise: (exerciseId: string) => void
}) {
  const exercises = useExercisesStore((s) => s.exercises)
  const [selectedExerciseId, setSelectedExerciseId] = useState('')

  const dayLabel = day.charAt(0).toUpperCase() + day.slice(1)
  const availableExercises = exercises.filter((ex) => !selectedExercises.includes(ex.id))

  const handleChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const exerciseId = e.target.value
    setSelectedExerciseId(exerciseId)
    if (exerciseId) {
      onAddExercise(exerciseId)
      setSelectedExerciseId('')
    }
  }

  const getExerciseName = (exerciseId: string) =>
    exercises.find((e) => e.id === exerciseId)?.name || 'Unknown Exercise'

  return (
    <div>
      <h3 className="section-title mb-4">
        Add exercises to <span className="text-zone">{dayLabel}</span>
      </h3>

      <div className="mb-6">
        <label className="field-label" htmlFor="exercise-select">
          Available Exercises
        </label>
        <select id="exercise-select" value={selectedExerciseId} onChange={handleChange} className="field-input min-h-11">
          <option value="">-- Select an exercise --</option>
          {availableExercises.map((exercise) => (
            <option key={exercise.id} value={exercise.id}>
              {exercise.name} ({formatTarget(exercise, 'x')})
            </option>
          ))}
        </select>
      </div>

      {selectedExercises.length > 0 ? (
        <div>
          <h4 className="field-label !mb-2">Selected Exercises</h4>
          <ul className="list-ruled">
            {selectedExercises.map((exerciseId) => (
              <li key={exerciseId} className="list-row justify-between">
                <span className="text-ink text-base font-medium">{getExerciseName(exerciseId)}</span>
                <button onClick={() => onRemoveExercise(exerciseId)} className="btn-ghost !px-3 -mr-3 !text-red-400 text-xs">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="text-ink-faint text-sm">No exercises selected yet</div>
      )}
    </div>
  )
}
