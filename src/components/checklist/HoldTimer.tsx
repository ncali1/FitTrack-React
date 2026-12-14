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
  /** Guided session: a centred clock about the size of the rest countdown, readable from the floor. */
  large?: boolean
}) {
  const { running, elapsedSeconds, start, stop } = useHoldTimer(targetSeconds)
  const reached = running && elapsedSeconds >= targetSeconds
  const progress = Math.min(1, elapsedSeconds / targetSeconds)

  return (
    <div className={large ? 'space-y-4' : 'space-y-3'}>
      <div
        className={
          large ? 'flex flex-col items-center gap-2 pt-2' : 'flex items-baseline justify-between gap-3'
        }
      >
        <span
          role="timer"
          aria-label="Hold time"
          className={`num font-semibold transition-colors ${
            large
              ? 'text-[clamp(4.5rem,26vw,7.5rem)] leading-[0.8] tracking-[-0.06em]'
              : 'text-6xl leading-none'
          } ${reached ? 'text-mark' : 'text-ink'}`}
        >
          {formatClock(elapsedSeconds)}
        </span>
        <span className={`num text-ink-faint ${large ? 'text-base' : 'text-sm'}`}>
          {large ? 'Target ' : '/ '}
          {formatClock(targetSeconds)}
        </span>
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
