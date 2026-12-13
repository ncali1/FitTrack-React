import { Play, Square } from 'lucide-react'
import { useHoldTimer } from '@/hooks/useHoldTimer'
import { formatClock } from '@/utils/exerciseTarget'

/**
 * The stopwatch on a timed exercise's log form: one big button to start the hold and stop
 * it, so it can be hit without looking from a plank. The clock counts up past the target
 * (turning chalk yellow once reached) and the time held fills in the form's seconds field.
 */
export function HoldTimer({
  targetSeconds,
  onHoldComplete,
  large = false,
}: {
  targetSeconds: number
  onHoldComplete: (seconds: number) => void
  /** Bigger clock for the guided session, where the form is the whole screen. */
  large?: boolean
}) {
  const { running, elapsedSeconds, start, stop } = useHoldTimer(targetSeconds)
  const reached = running && elapsedSeconds >= targetSeconds
  const progress = Math.min(1, elapsedSeconds / targetSeconds)

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <span
          role="timer"
          aria-label="Hold time"
          className={`num font-semibold leading-none transition-colors ${large ? 'text-7xl' : 'text-6xl'} ${
            reached ? 'text-mark' : 'text-ink'
          }`}
        >
          {formatClock(elapsedSeconds)}
        </span>
        <span className="num text-sm text-ink-faint">/ {formatClock(targetSeconds)}</span>
      </div>

      <div className="h-1 bg-surface-border" aria-hidden="true">
        <div
          className={`h-full origin-left transition-transform duration-300 ease-linear ${reached ? 'bg-mark-500' : 'bg-accent-500'}`}
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      <button
        type="button"
        onClick={() => (running ? onHoldComplete(stop()) : start())}
        className="btn-secondary w-full min-h-16 text-lg"
      >
        {running ? (
          <>
            <Square size={18} strokeWidth={2} />
            Stop hold
          </>
        ) : (
          <>
            <Play size={18} strokeWidth={2} />
            Start hold
          </>
        )}
      </button>
    </div>
  )
}
