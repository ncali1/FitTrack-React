/**
 * Decides when a new build may reload the page.
 *
 * Workout data is never at risk from an update: it lives in IndexedDB and localStorage,
 * which a service worker update doesn't touch. What a reload *can* lose is whatever is on
 * screen and not yet saved — reps typed but not logged, a half-edited routine. So a ready
 * update waits for a moment when nothing is on screen to lose:
 *
 * - the app is hidden (switched away from, phone locked), or
 * - the user switches tab in the app, which unmounts that screen's unsaved state anyway.
 *   The tab they chose is remembered across the reload so they land where they tapped.
 */
import { useUIStore } from '@/stores/ui'
import { RESUME_TAB_KEY } from './resumeTab'

let pending = false
let doReload = () => window.location.reload()
let listening = false

/** Called when a new build has taken over; reloads now if hidden, else at the next safe moment. */
export function reloadWhenSafe(reload: () => void = () => window.location.reload()) {
  if (document.visibilityState === 'hidden') {
    reload()
    return
  }
  pending = true
  doReload = reload
  if (listening) return
  listening = true

  document.addEventListener('visibilitychange', () => {
    if (pending && document.visibilityState === 'hidden') {
      pending = false
      doReload()
    }
  })
  useUIStore.subscribe((state, prev) => {
    if (pending && state.activeTab !== prev.activeTab) {
      pending = false
      try {
        sessionStorage.setItem(RESUME_TAB_KEY, state.activeTab)
      } catch {
        // Private mode or storage full: they'll land on Home, nothing else is lost.
      }
      doReload()
    }
  })
}
