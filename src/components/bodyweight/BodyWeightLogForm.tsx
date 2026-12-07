import { useState } from 'react'
import type { FormEvent } from 'react'
import { useBodyWeightStore } from '@/stores/bodyWeight'
import { useSettingsStore } from '@/stores/settings'
import { toKg } from '@/utils/units'
import { todayString } from '@/utils/calculations'

/**
 * Small inline form for logging today's (or a past) body weight entry, laid open under a
 * hairline: date and weight side by side, a full-width Log button below on phones. Accepts input
 * in the user's preferred display unit and converts to canonical kg before saving —
 * logging again on the same date overwrites that date's entry.
 */
export function BodyWeightLogForm() {
  const logWeight = useBodyWeightStore((s) => s.logWeight)
  const weightUnit = useSettingsStore((s) => s.weightUnit)

  // Read on each render rather than once at module load, so a form left open past
  // midnight doesn't keep offering yesterday as "today".
  const today = todayString()
  const [date, setDate] = useState(today)
  const [weight, setWeight] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (weight == null) return

    try {
      setIsSubmitting(true)
      setSubmitError(null)

      const weightKg = toKg(weight, weightUnit)!
      await logWeight(date, weightKg)

      setWeight(null)
    } catch (err) {
      console.error('Failed to log body weight:', err)
      setSubmitError('Failed to save. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="border-t border-surface-border pt-5">
      <h3 className="display text-lg text-ink mb-4">Log Weight</h3>

      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3 items-end sm:grid-cols-[minmax(10rem,1fr)_minmax(8rem,1fr)_auto]">
        <div>
          <label htmlFor="bw-date" className="field-label">
            Date
          </label>
          <input
            id="bw-date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            type="date"
            max={today}
            className="field-input min-h-11"
          />
        </div>

        <div>
          <label htmlFor="bw-weight" className="field-label">
            Weight ({weightUnit})
          </label>
          <input
            id="bw-weight"
            value={weight ?? ''}
            onChange={(e) => setWeight(e.target.value === '' ? null : Number(e.target.value))}
            type="number"
            inputMode="decimal"
            step={0.1}
            min={0}
            placeholder={weightUnit === 'kg' ? '75.0' : '165.0'}
            className="field-input min-h-11 text-lg"
          />
        </div>

        <button type="submit" disabled={isSubmitting || !weight} className="btn-primary col-span-2 sm:col-span-1">
          {isSubmitting ? 'Saving...' : 'Log'}
        </button>
      </form>

      {submitError && <p className="field-error mt-2">{submitError}</p>}
    </div>
  )
}
