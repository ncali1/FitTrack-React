import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { useExercisesStore } from '@/stores/exercises'
import type { Exercise } from '@/types'
import {
  validateExerciseName,
  validateSets,
  validateReps,
  validateSeconds,
  validateMuscleGroups,
} from '@/utils/validators'
import { muscleGroupStyle } from '@/utils/muscleGroupStyles'
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock'
import { CUSTOM_POSE_NOTE } from '@/components/library/customPose'

interface FormData {
  name: string
  targetSets: number
  targetReps: number
  /** Whether each set is a timed hold rather than reps. */
  timed: boolean
  /** Hold length per set, used only when `timed`. */
  targetSeconds: number
  targetMuscleGroups: string[]
  notes: string
  /** Custom rest duration override, in seconds; empty string means "use the app default". */
  restSeconds: number | null
}

type FormErrors = Partial<Record<keyof FormData, string>>

/** Canonical set of muscle group names usable across the app — kept here since this form is their point of entry. */
export const MUSCLE_GROUP_OPTIONS = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Forearms',
  'Legs',
  'Quadriceps',
  'Hamstrings',
  'Calves',
  'Glutes',
  'Core',
]

function blankForm(): FormData {
  return {
    name: '',
    targetSets: 3,
    targetReps: 10,
    timed: false,
    targetSeconds: 30,
    targetMuscleGroups: [],
    notes: '',
    restSeconds: null,
  }
}

function toFormData(exercise: Exercise): FormData {
  return {
    name: exercise.name,
    targetSets: exercise.targetSets,
    targetReps: exercise.targetReps,
    timed: exercise.targetSeconds != null,
    targetSeconds: exercise.targetSeconds ?? 30,
    targetMuscleGroups: [...exercise.targetMuscleGroups],
    notes: exercise.notes ?? '',
    restSeconds: exercise.restSeconds ?? null,
  }
}

/**
 * Modal sheet for creating a new exercise or editing an existing one: the required fields
 * first (name, reps-or-time, big mono sets and reps or seconds, muscle chips), the optional ones below a hairline. When `exercise` is
 * provided the form is pre-populated for editing; otherwise it starts blank for creation.
 * Callers should mount this with `key={exercise?.id ?? 'new'}` so switching which
 * exercise is being edited resets form state via remount rather than an effect.
 */
export function ExerciseForm({
  exercise,
  onSubmit,
  onCancel,
}: {
  exercise?: Exercise | null
  onSubmit: () => void
  onCancel: () => void
}) {
  useBodyScrollLock()
  const createExercise = useExercisesStore((s) => s.createExercise)
  const updateExercise = useExercisesStore((s) => s.updateExercise)

  const [form, setForm] = useState<FormData>(() => (exercise ? toFormData(exercise) : blankForm()))
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const validateField = (field: keyof FormData, data: FormData): string | undefined => {
    if (field === 'name') return validateExerciseName(data.name).error
    if (field === 'targetSets') return validateSets(data.targetSets).error
    if (field === 'targetReps') return data.timed ? undefined : validateReps(data.targetReps).error
    if (field === 'targetSeconds') return data.timed ? validateSeconds(data.targetSeconds).error : undefined
    if (field === 'targetMuscleGroups') return validateMuscleGroups(data.targetMuscleGroups).error
    return undefined
  }

  const handleBlur = (field: keyof FormData) => {
    setErrors((prev) => ({ ...prev, [field]: validateField(field, form) }))
  }

  const toggleMuscleGroup = (group: string) => {
    setForm((prev) => ({
      ...prev,
      targetMuscleGroups: prev.targetMuscleGroups.includes(group)
        ? prev.targetMuscleGroups.filter((g) => g !== group)
        : [...prev.targetMuscleGroups, group],
    }))
  }

  const validateAll = (data: FormData): FormErrors => ({
    name: validateField('name', data),
    targetSets: validateField('targetSets', data),
    targetReps: validateField('targetReps', data),
    targetSeconds: validateField('targetSeconds', data),
    targetMuscleGroups: validateField('targetMuscleGroups', data),
  })

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const nextErrors = validateAll(form)
    setErrors(nextErrors)
    if (Object.values(nextErrors).some((err) => err !== undefined)) return

    // The reps field is hidden on a timed exercise, but the record still needs a valid count.
    const targetReps = form.timed && !validateReps(form.targetReps).valid ? 1 : form.targetReps

    try {
      setIsSubmitting(true)
      setSubmitError(null)

      if (exercise) {
        const updated = await updateExercise(exercise.id, {
          name: form.name,
          targetSets: form.targetSets,
          targetReps,
          targetSeconds: form.timed ? form.targetSeconds : undefined,
          targetMuscleGroups: [...form.targetMuscleGroups],
          notes: form.notes.trim() || undefined,
          restSeconds: form.restSeconds ?? 0,
        })
        toast.success(`${updated.name} updated`)
      } else {
        const created = await createExercise(
          form.name,
          form.targetSets,
          targetReps,
          [...form.targetMuscleGroups],
          form.notes,
          form.restSeconds ?? undefined,
          form.timed ? form.targetSeconds : undefined
        )
        toast.success(`${created.name} created`)
      }

      onSubmit()
    } catch (err) {
      console.error('Failed to save exercise:', err)
      setSubmitError('Failed to save exercise. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Portaled to <body> — an ancestor tab-content wrapper has a lingering `transform`
  // (from its entrance animation's fill-mode) which creates a containing block for
  // `position: fixed` descendants, the same class of issue TopBar's backdrop-blur has.
  return createPortal(
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel()
      }}
    >
      <div className="modal-panel">
        <div className="p-6">
          <h2 className="text-4xl font-black leading-[0.9] mb-6">{exercise ? 'Edit Exercise' : 'Create Exercise'}</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name Field */}
            <div>
              <label htmlFor="name" className="field-label">
                Exercise Name *
              </label>
              <input
                id="name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                onBlur={() => handleBlur('name')}
                placeholder="e.g., Bench Press"
                className="field-input !py-3 text-base"
              />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>

            {/* Reps or a timed hold (plank, wall sit) */}
            <div>
              <span className="field-label">Measured by</span>
              <div className="grid grid-cols-2 gap-2">
                {([false, true] as const).map((timed) => (
                  <button
                    key={String(timed)}
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, timed }))
                      setErrors((prev) => ({ ...prev, targetReps: undefined, targetSeconds: undefined }))
                    }}
                    aria-pressed={form.timed === timed}
                    className={`chip min-h-11 ${form.timed === timed ? 'chip-on' : ''}`}
                  >
                    {timed ? 'Time' : 'Reps'}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Sets / Reps (or Seconds) side by side */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="targetSets" className="field-label">
                  Target Sets *
                </label>
                <input
                  id="targetSets"
                  type="number"
                  min={1}
                  value={form.targetSets}
                  onChange={(e) => setForm((prev) => ({ ...prev, targetSets: Number(e.target.value) }))}
                  onBlur={() => handleBlur('targetSets')}
                  inputMode="numeric"
                  placeholder="3"
                  className="field-input !py-2 text-3xl font-semibold"
                />
                {errors.targetSets && <p className="field-error">{errors.targetSets}</p>}
              </div>

              {form.timed ? (
                <div>
                  <label htmlFor="targetSeconds" className="field-label">
                    Target Seconds *
                  </label>
                  <input
                    id="targetSeconds"
                    type="number"
                    min={1}
                    value={form.targetSeconds}
                    onChange={(e) => setForm((prev) => ({ ...prev, targetSeconds: Number(e.target.value) }))}
                    onBlur={() => handleBlur('targetSeconds')}
                    inputMode="numeric"
                    placeholder="30"
                    className="field-input !py-2 text-3xl font-semibold"
                  />
                  {errors.targetSeconds && <p className="field-error">{errors.targetSeconds}</p>}
                </div>
              ) : (
                <div>
                  <label htmlFor="targetReps" className="field-label">
                    Target Reps *
                  </label>
                  <input
                    id="targetReps"
                    type="number"
                    min={1}
                    value={form.targetReps}
                    onChange={(e) => setForm((prev) => ({ ...prev, targetReps: Number(e.target.value) }))}
                    onBlur={() => handleBlur('targetReps')}
                    inputMode="numeric"
                    placeholder="10"
                    className="field-input !py-2 text-3xl font-semibold"
                  />
                  {errors.targetReps && <p className="field-error">{errors.targetReps}</p>}
                </div>
              )}
            </div>

            {/* Muscle Groups Field */}
            <div>
              <span className="field-label">Target Muscle Groups *</span>
              <div className="flex flex-wrap gap-2">
                {MUSCLE_GROUP_OPTIONS.map((group) => {
                  const selected = form.targetMuscleGroups.includes(group)
                  const style = muscleGroupStyle(group)
                  return (
                    <label
                      key={group}
                      className={
                        selected
                          ? `chip px-3.5 min-h-11 cursor-pointer select-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-400 ${style.pill}`
                          : 'chip px-3.5 min-h-11 cursor-pointer select-none hover:border-ink-faint hover:text-ink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-400'
                      }
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={selected}
                        onChange={() => toggleMuscleGroup(group)}
                      />
                      {group}
                    </label>
                  )
                })}
              </div>
              {errors.targetMuscleGroups && <p className="field-error">{errors.targetMuscleGroups}</p>}
              {!exercise && <p className="text-xs text-ink-faint mt-2">{CUSTOM_POSE_NOTE}</p>}
            </div>

            {/* Notes Field — the optional fields sit under a hairline, apart from the required ones */}
            <div className="border-t border-surface-border pt-5">
              <label htmlFor="notes" className="field-label">
                Notes <span className="text-ink-faint normal-case font-normal">optional</span>
              </label>
              <textarea
                id="notes"
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Form cues, a video link, anything worth remembering"
                rows={2}
                className="field-input resize-none"
              />
            </div>

            {/* Custom Rest Duration */}
            <div>
              <label htmlFor="restSeconds" className="field-label">
                Custom rest (seconds){' '}
                <span className="text-ink-faint normal-case font-normal">optional — overrides the default</span>
              </label>
              <input
                id="restSeconds"
                type="number"
                min={0}
                inputMode="numeric"
                value={form.restSeconds ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, restSeconds: e.target.value === '' ? null : Number(e.target.value) }))
                }
                placeholder="e.g., 180 for heavy compound lifts"
                className="field-input"
              />
            </div>

            {/* Submit Error Banner */}
            {submitError && (
              <div className="alert-error">
                <p className="text-red-400 text-sm">{submitError}</p>
                <button
                  type="button"
                  onClick={() => setSubmitError(null)}
                  className="text-red-400 hover:text-red-300 ml-2 text-lg leading-none"
                  aria-label="Dismiss error"
                >
                  &times;
                </button>
              </div>
            )}

            {/* Form Actions */}
            <div className="flex gap-3 border-t border-surface-border pt-5">
              <button type="button" onClick={onCancel} className="btn-secondary flex-1">
                Cancel
              </button>
              <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
                {isSubmitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body
  )
}
