/** What a manual "Check for updates" found. */
export type UpdateCheckResult = 'updating' | 'up-to-date' | 'unavailable'

/**
 * Asks the service worker for a newer build right now. When one is found it installs, and
 * the autoUpdate registration in `appUpdate.ts` reloads the page onto it. Kept apart from
 * `appUpdate.ts` so it only touches the standard API and needs no build-time module.
 * Resolves 'unavailable' where there's no service worker (native app, dev server) or offline.
 */
export async function checkForUpdate(): Promise<UpdateCheckResult> {
  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    if (!registration || !navigator.onLine) return 'unavailable'
    await registration.update()
    return registration.installing || registration.waiting ? 'updating' : 'up-to-date'
  } catch (err) {
    console.error('Failed to check for an app update:', err)
    return 'unavailable'
  }
}
