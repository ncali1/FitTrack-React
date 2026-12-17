/**
 * Carries the tab the user tapped across an update reload (see `reloadWhenSafe.ts`). Its own
 * module so the UI store can read it without importing the reload logic, which imports the store.
 */

/** sessionStorage key holding the tab to open after an update reload. */
export const RESUME_TAB_KEY = 'fittrack-resume-tab'

/** The tab to reopen after an update reload, if there was one. Read once, on boot. */
export function takeResumeTab(): string | null {
  try {
    const tab = sessionStorage.getItem(RESUME_TAB_KEY)
    sessionStorage.removeItem(RESUME_TAB_KEY)
    return tab
  } catch {
    return null
  }
}
