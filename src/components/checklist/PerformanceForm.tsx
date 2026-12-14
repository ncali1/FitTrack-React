import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { FormEvent } from 'react'
import type { ExercisePerformance, DifficultyLevel } from '@/types'
import { useSettingsStore } from '@/stores/settings'
import { formatWeight, fromKg, toKg } from '@/utils/units'
import type { PerformanceSuggestion } from '@/utils/progressiveOverload'
import { Flame } from 'lucide-react'
import { calculatePlateLoading, formatPlateBreakdown } from '@/utils/plateCalculator'
import { generateWarmupSets } from '@/utils/warmupSets'
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock'
import { formatDuration } from '@/utils/exerciseTarget'
import { validateSeconds } from '@/utils/validators'
import { HoldTimer } from './HoldTimer'

interface FormData {
  actualSets: number | null
  actualReps: number | null
  /** Seconds held per set; only used on timed exercises, in place of reps. */
  actualSeconds: number | null
  weight: number | null
  difficultyLevel: DifficultyLevel | null
  rpe: number | null
  isWarmup: boolean
}

type FormErrors = Partial<Record<keyof FormData, string>>

/**
 * Difficulty is a choice, not a verdict, so all three pick the same selected style (green,
 * like every other chip) rather than a traffic-light colour each: red is kept for errors.
 */
const DIFFICULTY_LEVELS: { value: DifficultyLevel; label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'hard', label: 'Hard' },
]

/** The numbers being typed mid-set are the biggest thing on the form after the lift's name. */
const BIG_INPUT = 'field-input text-3xl font-semibold py-3'

/** 6-10 in half-point steps — the conventional RPE range for a working set. */
const RPE_OPTIONS = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10]

/**
 * Form for logging actual performance data (sets, reps, optional weight, difficulty
 * level) after marking an exercise as completed. Pre-fills from `existingPerformance`
 * when editing a previously logged entry. Callers should mount this with
 * `key={existingPerformance?.timestamp ?? 'new'}` so switching which exercise/entry is
 * being logged resets form state via remount.
 *
 * Renders as a modal by default (the ad-hoc checklist-tap flow); pass `inline` to render
 * just the card content with no overlay/backdrop, for embedding directly in a page flow
 * like the guided session's per-exercise logging step. `onCancel` is optional in that
 * mode since there's often no "back out" affordance mid-session.
 *
 * When there's no `existingPerformance` (a fresh log, not an edit), an optional
 * `suggestion` — from `suggestNextPerformance`, based on this exercise's history —
 * pre-fills the fields instead of leaving them blank, with its rationale shown above
 * the form.
 *
 * The header leads with the lift and the weight × reps to aim for, set large so they read
 * at arm's length mid-workout; the inputs below are big mono figures.
 *
 * Once a working weight is entered, a collapsed "warm-up sets" ramp (with plate loading)
 * can be opened under the weight field — guidance only, nothing is logged from it; a
 * warm-up you want on record is still logged with the warm-up checkbox.
 *
 * A timed exercise (`targetSeconds` set) logs seconds held instead of reps, and shows a
 * hold timer above the fields that fills the seconds in when stopped. The warm-up ramp is
 * left out there: it's a weight × reps ladder that doesn't apply to a hold.
 */
export function PerformanceForm({
  exerciseName,
  targetSets,
  targetReps,
  targetSeconds,
  notes,
  existingPerformance,
  suggestion,
  onSubmit,
  onCancel,
  inline = false,
  submitLabel,
}: {
  exerciseId: string
  exerciseName: string
  targetSets: number
  targetReps: number
  /** Set for a timed exercise: logs a hold of this many seconds per set instead of reps. */
  targetSeconds?: number
  /** The exercise's own saved notes (form cues, a video link) — not the same as `suggestion.note`. */
  notes?: string
  existingPerformance?: ExercisePerformance | null
  suggestion?: PerformanceSuggestion | null
  onSubmit: (performance: Omit<ExercisePerformance, 'exerciseId' | 'timestamp'>) => void
  onCancel?: () => void
  inline?: boolean
  submitLabel?: string
}) {
  useBodyScrollLock(!inline)
  const weightUnit = useSettingsStore((s) => s.weightUnit)
  const timed = targetSeconds != null && targetSeconds > 0

  const [form, setForm] = useState<FormData>(() => {
    if (existingPerformance) {
      return {
        actualSets: existingPerformance.actualSets ?? null,
        actualReps: existingPerformance.actualReps ?? null,
        actualSeconds: existingPerformance.actualSeconds ?? null,
        weight: fromKg(existingPerformance.weight, weightUnit),
        difficultyLevel: existingPerformance.difficultyLevel ?? null,
        rpe: existingPerformance.rpe ?? null,
        isWarmup: existingPerformance.isWarmup ?? false,
      }
    }
    if (suggestion) {
      return {
        actualSets: suggestion.actualSets,
        actualReps: suggestion.actualReps ?? null,
        actualSeconds: suggestion.actualSeconds ?? null,
        weight: fromKg(suggestion.weight, weightUnit),
        difficultyLevel: null,
        rpe: null,
        isWarmup: false,
      }
    }
    return {
      actualSets: null,
      actualReps: null,
      actualSeconds: null,
      weight: null,
      difficultyLevel: null,
      rpe: null,
      isWarmup: false,
    }
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showWarmups, setShowWarmups] = useState(false)
  const warmupSets = !timed && form.weight != null ? generateWarmupSets(form.weight, weightUnit) : []

  const validateField = (field: keyof FormData, data: FormData): string | undefined => {
    if (field === 'actualSets') {
      if (data.actualSets === null || !Number.isInteger(data.actualSets) || data.actualSets < 1) {
        return 'Sets must be a positive number'
      }
    } else if (field === 'actualSeconds') {
      if (timed) return validateSeconds(data.actualSeconds).error
    } else if (field === 'actualReps') {
      if (timed) return undefined
      if (data.actualReps === null || !Number.isInteger(data.actualReps) || data.actualReps < 1) {
        return 'Reps must be a positive number'
      }
    } else if (field === 'weight') {
      if (data.weight !== null && data.weight < 0) return 'Weight must be a positive number'
    } else if (field === 'difficultyLevel') {
      if (!data.difficultyLevel) return 'Difficulty level is required'
    }
    return undefined
  }

  const handleBlur = (field: keyof FormData) => {
    setErrors((prev) => ({ ...prev, [field]: validateField(field, form) }))
  }

  const numberOrNull = (value: string): number | null => (value === '' ? null : Number(value))

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()

    const nextErrors: FormErrors = {
      actualSets: validateField('actualSets', form),
      actualReps: validateField('actualReps', form),
      actualSeconds: validateField('actualSeconds', form),
      weight: validateField('weight', form),
      difficultyLevel: validateField('difficultyLevel', form),
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some((err) => err !== undefined)) return

    try {
      setIsSubmitting(true)
      onSubmit({
        completed: true,
        actualSets: form.actualSets!,
        ...(timed ? { actualSeconds: form.actualSeconds! } : { actualReps: form.actualReps! }),
        weight: toKg(form.weight, weightUnit) ?? undefined,
        difficultyLevel: form.difficultyLevel!,
        rpe: form.rpe ?? undefined,
        isWarmup: form.isWarmup || undefined,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // The weight × reps to aim for today: the history-based suggestion when there is one
  // (it's what the fields are pre-filled with), otherwise the exercise's plan.
  const showSuggestion = !existingPerformance && suggestion != null
  const aimSets = showSuggestion ? suggestion.actualSets : targetSets
  const aimPerSet = timed
    ? formatDuration(showSuggestion ? (suggestion.actualSeconds ?? targetSeconds) : targetSeconds)
    : String(showSuggestion ? (suggestion.actualReps ?? targetReps) : targetReps)
  const planPerSet = timed ? formatDuration(targetSeconds) : String(targetReps)
  const aimWeight = showSuggestion && suggestion.weight != null ? formatWeight(suggestion.weight, weightUnit) : null

  const content = (
    <div className={inline ? 'pt-1' : 'p-6'}>
      <h2 className="section-title text-sm text-ink-muted mb-2">Log Performance</h2>
      <p className={`display text-ink text-balance ${inline ? 'text-5xl leading-[0.9]' : 'text-3xl'}`}>{exerciseName}</p>
      <div className="flex items-baseline gap-3 mt-3">
        <span className="eyebrow">Target</span>
        <span className={`num font-semibold text-ink leading-none ${inline ? 'text-4xl' : 'text-2xl'}`}>
          {aimSets}×{aimPerSet}
          {aimWeight !== null && (
            <span className="text-ink-muted">
              {' '}@ {aimWeight}
              <span className="text-[0.5em] text-ink-faint">{weightUnit}</span>
            </span>
          )}
        </span>
      </div>
      {showSuggestion && (
        <p className="text-xs text-ink-muted mt-2">
          {suggestion.note} <span className="text-ink-faint">(target: {targetSets}×{planPerSet})</span>
        </p>
      )}
      {notes && <p className="text-sm text-ink-muted border-l-2 border-surface-border pl-3 mt-3">{notes}</p>}

      <form onSubmit={handleSubmit} className={`space-y-5 border-t border-surface-border pt-5 ${inline ? 'mt-6' : 'mt-5'}`}>
        {timed && (
          <HoldTimer
            targetSeconds={targetSeconds}
            large={inline}
            onHoldComplete={(seconds) => {
              setForm((prev) => ({ ...prev, actualSeconds: seconds }))
              setErrors((prev) => ({ ...prev, actualSeconds: undefined }))
            }}
          />
        )}

        <div className="grid grid-cols-2 gap-x-4 gap-y-5">
          <div>
            <label htmlFor="actualSets" className="field-label">
              Actual Sets *
            </label>
            <input
              id="actualSets"
              type="number"
              inputMode="numeric"
              min={1}
              value={form.actualSets ?? ''}
              onChange={(e) => setForm((prev) => ({ ...prev, actualSets: numberOrNull(e.target.value) }))}
              onBlur={() => handleBlur('actualSets')}
              placeholder="3"
              className={BIG_INPUT}
            />
            {errors.actualSets && <p className="field-error">{errors.actualSets}</p>}
          </div>

          {timed ? (
            <div>
              <label htmlFor="actualSeconds" className="field-label">
                Seconds per set *
              </label>
              <input
                id="actualSeconds"
                type="number"
                inputMode="numeric"
                min={1}
                value={form.actualSeconds ?? ''}
                onChange={(e) => setForm((prev) => ({ ...prev, actualSeconds: numberOrNull(e.target.value) }))}
                onBlur={() => handleBlur('actualSeconds')}
                placeholder={String(targetSeconds)}
                className={BIG_INPUT}
              />
              {errors.actualSeconds && <p className="field-error">{errors.actualSeconds}</p>}
            </div>
          ) : (
            <div>
              <label htmlFor="actualReps" className="field-label">
                Actual Reps *
              </label>
              <input
                id="actualReps"
                type="number"
                inputMode="numeric"
                min={1}
                value={form.actualReps ?? ''}
                onChange={(e) => setForm((prev) => ({ ...prev, actualReps: numberOrNull(e.target.value) }))}
                onBlur={() => handleBlur('actualReps')}
                placeholder="10"
                className={BIG_INPUT}
              />
              {errors.actualReps && <p className="field-error">{errors.actualReps}</p>}
            </div>
          )}

          {/* Weight (optional) */}
          <div className="col-span-2">
            <label htmlFor="weight" className="field-label">
              Weight ({weightUnit}) <span className="text-ink-faint normal-case font-normal">optional</span>
            </label>
            <input
              id="weight"
              type="number"
              inputMode="decimal"
              min={0}
              step={0.5}
              value={form.weight ?? ''}
              onChange={(e) => setForm((prev) => ({ ...prev, weight: numberOrNull(e.target.value) }))}
              onBlur={() => handleBlur('weight')}
              placeholder={weightUnit === 'kg' ? 'e.g., 60' : 'e.g., 135'}
              className={BIG_INPUT}
            />
            {errors.weight && <p className="field-error">{errors.weight}</p>}
            {!errors.weight && form.weight != null && form.weight > 0 && (
              <p className="num text-xs text-ink-muted mt-2">
                {formatPlateBreakdown(calculatePlateLoading(form.weight, weightUnit), weightUnit)}
              </p>
            )}
            {!errors.weight && !form.isWarmup && warmupSets.length > 0 && (
              <div className="mt-1">
                <button
                  type="button"
                  onClick={() => setShowWarmups((v) => !v)}
                  aria-expanded={showWarmups}
                  className="btn-ghost -ml-4 min-h-11"
                >
                  <Flame size={16} strokeWidth={2} />
                  {showWarmups ? 'Hide warm-up sets' : 'Show warm-up sets'}
                </button>
                {showWarmups && (
                  <ol aria-label="Warm-up sets" className="list-ruled mt-1">
                    {warmupSets.map((set) => (
                      <li key={set.weight} className="flex items-baseline gap-3 py-2 text-xs">
                        <span className="num text-sm text-ink font-semibold w-24 flex-none">
                          {set.weight}
                          {weightUnit} × {set.reps}
                        </span>
                        <span className="text-ink-faint">
                          {formatPlateBreakdown(calculatePlateLoading(set.weight, weightUnit), weightUnit)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </div>
        </div>

        <label className="flex items-center gap-3 min-h-11 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={form.isWarmup}
            onChange={(e) => setForm((prev) => ({ ...prev, isWarmup: e.target.checked }))}
            className="w-5 h-5 flex-none accent-accent-500"
          />
          <span className="text-sm text-ink-muted">
            Warm-up set{' '}
            <span className="text-ink-faint">— excluded from PRs, volume, and suggestions</span>
          </span>
        </label>

        {/* Difficulty Level */}
        <div>
          <span className="field-label">Difficulty Level *</span>
          <div className="grid grid-cols-3 gap-2">
            {DIFFICULTY_LEVELS.map((level) => (
              <label
                key={level.value}
                className={`chip min-h-12 cursor-pointer text-xs ${form.difficultyLevel === level.value ? 'chip-on' : 'hover:border-ink-faint'}`}
              >
                <input
                  type="radio"
                  name="difficultyLevel"
                  value={level.value}
                  checked={form.difficultyLevel === level.value}
                  onChange={() => setForm((prev) => ({ ...prev, difficultyLevel: level.value }))}
                  className="sr-only"
                />
                {level.label}
              </label>
            ))}
          </div>
          {errors.difficultyLevel && <p className="field-error">{errors.difficultyLevel}</p>}
        </div>

        {/* RPE — optional, more granular alternative alongside Difficulty */}
        <div>
          <span className="field-label">
            RPE <span className="text-ink-faint normal-case font-normal">optional</span>
          </span>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {RPE_OPTIONS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, rpe: prev.rpe === value ? null : value }))}
                aria-pressed={form.rpe === value}
                className={
                  form.rpe === value
                    ? 'flex-none min-w-11 min-h-11 px-2.5 chip chip-on'
                    : 'flex-none min-w-11 min-h-11 px-2.5 chip'
                }
              >
                {value}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className={`flex gap-3 ${inline ? 'pt-1' : 'pt-2'}`}>
          {onCancel && (
            <button type="button" onClick={onCancel} className="btn-secondary flex-1">
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className={inline ? 'btn-primary flex-1 min-h-16 text-lg' : 'btn-primary flex-1'}
          >
            {isSubmitting ? 'Saving...' : (submitLabel ?? 'Save')}
          </button>
        </div>
      </form>
    </div>
  )

  if (inline) return content

  // Portaled to <body> — an ancestor tab-content wrapper has a lingering `transform`
  // (from its entrance animation's fill-mode) which, like TopBar's backdrop-blur,
  // creates a containing block for `position: fixed` descendants. Without the portal
  // this modal resolves "fixed" against that ancestor instead of the viewport.
  return createPortal(
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel?.()
      }}
    >
      <div className="modal-panel">{content}</div>
    </div>,
    document.body
  )
}
