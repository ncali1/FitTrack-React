import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useSettingsStore } from '@/stores/settings'

const REST_PRESETS = [30, 60, 90, 120, 180]
const MAX_REST_SECONDS = 900

/** Option chips here are setting controls, so they get a full 44px target and larger type. */
const chipClass = (active: boolean, size: 'sm' | 'md' = 'sm') =>
  `chip min-h-11 ${size === 'md' ? 'min-w-14 px-4 !text-xs' : 'px-0 !text-sm'}${active ? ' chip-on' : ''}`

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="list-row justify-between">
      <div className="min-w-0">
        <div className="text-base text-ink">{label}</div>
        {hint && <div className="text-xs text-ink-muted mt-0.5">{hint}</div>}
      </div>
      {children}
    </div>
  )
}

/**
 * A square on/off switch. Off is an outlined track with a faint knob, on is a filled
 * green track, so the state reads without colour alone (knob position + fill).
 */
function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex-none -my-1.5 -mr-1 p-1.5 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
    >
      <span
        className={`block w-12 h-7 rounded-sm border p-0.5 transition-colors duration-200 ease-out ${
          checked ? 'bg-accent-500 border-accent-500' : 'bg-canvas-900 border-surface-border'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-sm transition-[transform,background-color] duration-200 ease-out ${
            checked ? 'translate-x-5 bg-canvas-950' : 'translate-x-0 bg-ink-faint'
          }`}
        />
      </span>
    </button>
  )
}

/**
 * Per-device workout preferences: units, rest timer length and alerts, screen wake lock,
 * reminders. Laid out as an open ruled list under a section heading, with every control a
 * full-size chip or switch so it can be changed one-handed.
 */
export function PreferencesCard() {
  const weightUnit = useSettingsStore((s) => s.weightUnit)
  const toggleWeightUnit = useSettingsStore((s) => s.toggleWeightUnit)
  const distanceUnit = useSettingsStore((s) => s.distanceUnit)
  const setDistanceUnit = useSettingsStore((s) => s.setDistanceUnit)
  const restDuration = useSettingsStore((s) => s.restDuration)
  const setRestDuration = useSettingsStore((s) => s.setRestDuration)
  const restTimerSound = useSettingsStore((s) => s.restTimerSound)
  const setRestTimerSound = useSettingsStore((s) => s.setRestTimerSound)
  const restTimerVibrate = useSettingsStore((s) => s.restTimerVibrate)
  const setRestTimerVibrate = useSettingsStore((s) => s.setRestTimerVibrate)
  const keepScreenAwake = useSettingsStore((s) => s.keepScreenAwake)
  const setKeepScreenAwake = useSettingsStore((s) => s.setKeepScreenAwake)
  const remindersEnabled = useSettingsStore((s) => s.remindersEnabled)
  const setRemindersEnabled = useSettingsStore((s) => s.setRemindersEnabled)

  const isCustomRest = !REST_PRESETS.includes(restDuration)
  const [editingCustomRest, setEditingCustomRest] = useState(false)
  const [customRestInput, setCustomRestInput] = useState('')

  const openCustomRest = () => {
    setCustomRestInput(String(restDuration))
    setEditingCustomRest(true)
  }

  const submitCustomRest = (e: FormEvent) => {
    e.preventDefault()
    const seconds = Math.round(Number(customRestInput))
    if (!Number.isFinite(seconds) || seconds < 5 || seconds > MAX_REST_SECONDS) return
    setRestDuration(seconds)
    setEditingCustomRest(false)
  }

  return (
    <section aria-labelledby="preferences-heading">
      <h2 id="preferences-heading" className="section-title mb-3">
        Preferences
      </h2>

      <div className="list-ruled">
        <Row label="Units">
          <div className="flex gap-1.5">
            {(['kg', 'lb'] as const).map((unit) => (
              <button
                key={unit}
                onClick={() => weightUnit !== unit && toggleWeightUnit()}
                aria-pressed={weightUnit === unit}
                className={chipClass(weightUnit === unit, 'md')}
              >
                {unit}
              </button>
            ))}
          </div>
        </Row>

        <Row label="Distance">
          <div className="flex gap-1.5">
            {(['km', 'mi'] as const).map((unit) => (
              <button
                key={unit}
                onClick={() => setDistanceUnit(unit)}
                aria-pressed={distanceUnit === unit}
                className={chipClass(distanceUnit === unit, 'md')}
              >
                {unit}
              </button>
            ))}
          </div>
        </Row>

        <div className="py-4 space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-base text-ink">Rest timer</span>
            <span className="eyebrow">Seconds</span>
          </div>
          <div className="grid grid-cols-3 min-[360px]:grid-cols-6 gap-1.5">
            {REST_PRESETS.map((seconds) => (
              <button
                key={seconds}
                onClick={() => {
                  setRestDuration(seconds)
                  setEditingCustomRest(false)
                }}
                aria-pressed={restDuration === seconds}
                className={chipClass(restDuration === seconds)}
              >
                {seconds}s
              </button>
            ))}
            <button
              onClick={openCustomRest}
              aria-pressed={isCustomRest}
              className={`${chipClass(isCustomRest)}${isCustomRest ? '' : ' !text-[11px]'}`}
              aria-label="Custom rest time"
            >
              {isCustomRest ? `${restDuration}s` : 'Custom'}
            </button>
          </div>

          {editingCustomRest && (
            <form onSubmit={submitCustomRest} className="flex gap-2">
              <input
                value={customRestInput}
                onChange={(e) => setCustomRestInput(e.target.value)}
                type="number"
                inputMode="numeric"
                min={5}
                max={MAX_REST_SECONDS}
                className="field-input flex-1"
                aria-label="Rest time in seconds"
                autoFocus
              />
              <button type="submit" className="btn-primary !px-4 text-xs">
                Set
              </button>
              <button type="button" onClick={() => setEditingCustomRest(false)} className="btn-ghost !px-3 text-xs">
                Cancel
              </button>
            </form>
          )}
        </div>

        <Row label="Rest timer sound" hint="Play a tone when rest ends">
          <Switch label="Rest timer sound" checked={restTimerSound} onChange={setRestTimerSound} />
        </Row>

        <Row label="Rest timer vibration" hint="On devices that support it">
          <Switch label="Rest timer vibration" checked={restTimerVibrate} onChange={setRestTimerVibrate} />
        </Row>

        <Row label="Keep screen awake" hint="During guided workouts and rest timers">
          <Switch label="Keep screen awake" checked={keepScreenAwake} onChange={setKeepScreenAwake} />
        </Row>

        <Row label="Notifications">
          <Switch label="Notifications" checked={remindersEnabled === true} onChange={setRemindersEnabled} />
        </Row>
      </div>
    </section>
  )
}
