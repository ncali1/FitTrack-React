import { useState } from 'react'
import { Check } from 'lucide-react'
import { useSettingsStore } from '@/stores/settings'
import { ZoneArt } from '@/components/layout/ZoneArt'
import type { ZoneArtKind } from '@/components/layout/ZoneArt'

const GOAL_OPTIONS = ['Build strength', 'Lose weight', 'Stay consistent', 'General fitness']

/**
 * Each step borrows a tab's zone (its hue and equipment drawing), so the intro already
 * looks like the app it leads into and the colour changing tells you the step moved on.
 */
const STEPS: { zone: string; art: ZoneArtKind; headline: string; body: string }[] = [
  {
    zone: 'home',
    art: 'plate',
    headline: 'Welcome to FitTrack',
    body: 'Plan your training, log every set, and watch your progress add up.',
  },
  {
    zone: 'train',
    art: 'barbell',
    headline: 'What’s your main goal?',
    body: 'This tunes the suggestions you’ll see — you can change it anytime.',
  },
  {
    zone: 'profile',
    art: 'stopwatch',
    headline: 'Stay on track',
    body: 'A quiet nudge on the days you’ve got something planned.',
  },
]

/**
 * First-launch, three-step introduction: welcome, goal selection, and a notifications
 * opt-in. Shown once (gated by a localStorage flag in App.tsx) before the auth gate.
 * The goal choice is cosmetic/local only — there's no backing field for it in the data
 * model yet — but notifications wires directly into the same settings store the
 * Profile screen's toggle uses, so it's a real, persisted preference either way.
 *
 * Renders outside the main Layout, so it lays its own lit zone ground and drawing; the
 * headline sits low on the screen, near the thumb and the Next button, under the art.
 */
export function Onboarding({ onFinish }: { onFinish: () => void }) {
  const [step, setStep] = useState(0)
  const [goal, setGoal] = useState<string | null>(null)
  const remindersEnabled = useSettingsStore((s) => s.remindersEnabled)
  const setRemindersEnabled = useSettingsStore((s) => s.setRemindersEnabled)

  const current = STEPS[step]!
  const isLast = step === STEPS.length - 1

  const handleNext = () => {
    if (isLast) {
      onFinish()
    } else {
      setStep((s) => s + 1)
    }
  }

  return (
    <div className="zone relative min-h-screen flex flex-col pwa-safe-top pwa-safe-bottom" data-zone={current.zone}>
      <div className="zone-ground" aria-hidden="true" />
      <ZoneArt key={step} kind={current.art} />

      <div className="relative flex-1 flex flex-col w-full max-w-md mx-auto px-6 py-6">
        <div className="flex items-center justify-between">
          <span className="eyebrow">
            <span className="text-ink">{String(step + 1).padStart(2, '0')}</span> / {String(STEPS.length).padStart(2, '0')}
          </span>
          <button onClick={onFinish} className="btn-ghost -mr-4">
            Skip
          </button>
        </div>

        <div key={step} className="flex-1 flex flex-col justify-end gap-6 pt-40 pb-8 animate-pop-in">
          <div>
            <h1 className="page-title !mb-0 max-w-[10ch]">{current.headline}</h1>
            <p className="text-base leading-relaxed text-ink-muted mt-5 max-w-[32ch]">{current.body}</p>
          </div>

          {step === 1 && (
            <div className="list-ruled">
              {GOAL_OPTIONS.map((option) => {
                const selected = goal === option
                return (
                  <button
                    key={option}
                    onClick={() => setGoal(option)}
                    aria-pressed={selected}
                    className={`list-row row-press w-full text-left px-1 ${selected ? 'text-ink' : 'text-ink-muted'}`}
                  >
                    <span
                      className={`flex-none w-5 h-5 rounded-sm border flex items-center justify-center transition-colors ${
                        selected ? 'bg-accent-500 border-accent-500 text-canvas-950' : 'border-surface-border'
                      }`}
                    >
                      {selected && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                    </span>
                    <span className="flex-1 text-lg font-semibold">{option}</span>
                  </button>
                )
              })}
            </div>
          )}

          {step === 2 && (
            <div className="list-ruled">
              <div className="list-row justify-between px-1">
                <div>
                  <div className="text-lg font-semibold text-ink">Daily reminders</div>
                  <div className="text-sm text-ink-muted mt-0.5">A nudge on your training days</div>
                </div>
                <button
                  role="switch"
                  aria-checked={remindersEnabled === true}
                  aria-label="Daily reminders"
                  onClick={() => setRemindersEnabled(!remindersEnabled)}
                  className="flex-none min-h-11 flex items-center"
                >
                  <span
                    className={`w-12 h-7 rounded-sm p-0.5 border transition-colors ${
                      remindersEnabled ? 'bg-accent border-accent' : 'bg-canvas-800 border-surface-border'
                    }`}
                  >
                    <span
                      className={`block w-[22px] h-[22px] rounded-sm bg-ink transition-transform duration-150 ease-out ${
                        remindersEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={`h-1 transition-colors duration-200 ${i === step ? 'bg-zone' : i < step ? 'bg-ink-muted' : 'bg-surface-border'}`}
              />
            ))}
          </div>
          <button className="btn-primary w-full min-h-14 text-base" onClick={handleNext}>
            {isLast ? 'Get started' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}
