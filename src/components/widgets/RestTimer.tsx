import { useEffect, useState } from 'react'
import { useRestTimerStore } from '@/stores/restTimer'
import { useKeepAwake } from '@/hooks/useKeepAwake'
import { useSettingsStore } from '@/stores/settings'

/**
 * Floating countdown widget shown whenever the global rest timer is active. Callers
 * should mount this only while `useRestTimerStore((s) => s.active)` is true (see
 * App.tsx) rather than keeping it always-mounted and toggling visibility internally —
 * that way each activation is a fresh mount, so the enter animation below replays every
 * time instead of only on the very first rest period of the session. Being mounted only
 * while resting also makes it the natural place to keep the screen awake for the rest.
 *
 * Docked as a full-width strip above the bottom nav rather than a floating card: the
 * seconds are one big mono figure readable from the bench, with a draining bar on top.
 */
export function RestTimer() {
  const remaining = useRestTimerStore((s) => s.remaining)
  const duration = useRestTimerStore((s) => s.duration)
  const adjust = useRestTimerStore((s) => s.adjust)
  const stop = useRestTimerStore((s) => s.stop)

  const [entered, setEntered] = useState(false)

  useKeepAwake(useSettingsStore((s) => s.keepScreenAwake))

  useEffect(() => {
    const frame = requestAnimationFrame(() => setEntered(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  const fraction = duration > 0 ? Math.min(1, remaining / duration) : 0

  return (
    <div
      className={`fixed left-0 right-0 bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] sm:bottom-4 sm:left-4 sm:right-auto sm:w-80 z-50 transition duration-200 ease-out ${
        entered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
    >
      <div className="bg-canvas-950 sm:rounded-sm overflow-hidden">
        {/* Time left drains from the right along the top edge; the strip sits flush on the nav. */}
        <div className="h-1 bg-canvas-700" aria-hidden="true">
          <div
            className="h-full bg-accent-500"
            style={{ width: `${fraction * 100}%`, transition: 'width 1s linear' }}
          />
        </div>

        <div className="px-4 py-3 flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <p className="eyebrow">Rest timer</p>
            <p className="num text-6xl font-semibold text-ink leading-none mt-1 tracking-[-0.04em]" role="timer">
              {remaining}
              <span className="text-xl text-ink-faint tracking-normal">s</span>
            </p>
          </div>
          <div className="flex gap-1 flex-none">
            <button onClick={() => adjust(-15)} className="btn-secondary px-2.5 text-xs num">
              -15s
            </button>
            <button onClick={() => adjust(15)} className="btn-secondary px-2.5 text-xs num">
              +15s
            </button>
            <button onClick={stop} className="btn-ghost px-2.5 text-xs">
              Skip
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
