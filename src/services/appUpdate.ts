/**
 * Keeps an installed PWA on the latest build.
 *
 * The service worker only looks for a new build when the page is loaded from scratch. An app
 * added to the home screen (iOS especially) is usually resumed from memory instead, so it could
 * stay on an old build for weeks — the only way out was to remove and re-add it. This checks
 * again whenever the app comes back to the foreground and every hour while it's open; with
 * `registerType: 'autoUpdate'` a new build then installs by itself, and the page reloads onto
 * it at a moment that can't lose anything on screen (see `reloadWhenSafe.ts`).
 */
import { registerSW } from 'virtual:pwa-register'
import { reloadWhenSafe } from './reloadWhenSafe'

/** Don't hit the network more often than this on foreground. */
const MIN_CHECK_INTERVAL_MS = 60 * 1000
const PERIODIC_CHECK_MS = 60 * 60 * 1000

/** Registers the service worker and starts the foreground / hourly update checks. Call once on boot. */
export function startAppUpdates() {
  if (!('serviceWorker' in navigator)) return
  let lastCheck = 0

  registerSW({
    immediate: true,
    onNeedReload: () => reloadWhenSafe(),
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const check = () => {
        if (!navigator.onLine || Date.now() - lastCheck < MIN_CHECK_INTERVAL_MS) return
        lastCheck = Date.now()
        registration.update().catch((err) => console.error('Failed to check for an app update:', err))
      }
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
      setInterval(check, PERIODIC_CHECK_MS)
    },
    onRegisterError(err) {
      console.error('Failed to register the service worker:', err)
    },
  })
}
