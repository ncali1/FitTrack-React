import { useEffect } from 'react'
import { Trophy } from 'lucide-react'

const DISMISS_DELAY_MS = 3200

/**
 * Brief celebratory toast shown when a logged performance beats a prior personal
 * record. Auto-dismisses after a few seconds. Callers should mount this only while
 * there's a message to show, keyed by an id that changes on every new PR (not just the
 * message text, which two different PRs can share) — so each one gets a fresh
 * celebrate-in animation via remount.
 *
 * A solid slab of the yellow `mark` colour — the one place the app fills a whole strip
 * with it — so a record reads as an event at a glance, without confetti or motion beyond
 * the short entrance.
 */
export function PRToast({ message, onDismissed }: { message: string; onDismissed: () => void }) {
  useEffect(() => {
    const dismissTimer = setTimeout(onDismissed, DISMISS_DELAY_MS)
    return () => clearTimeout(dismissTimer)
  }, [onDismissed])

  return (
    <div
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 w-full max-w-sm pwa-safe-top animate-celebrate-in"
      role="status"
    >
      <div className="bg-mark-500 text-canvas-950 rounded-sm px-4 py-3.5 flex items-center gap-3.5">
        <Trophy size={30} strokeWidth={2.25} className="flex-shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="display text-2xl leading-none">New personal record</p>
          <p className="text-sm font-medium mt-1 opacity-80">{message}</p>
        </div>
      </div>
    </div>
  )
}
