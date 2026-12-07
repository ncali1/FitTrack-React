import { useState } from 'react'
import { useRoutineStore, selectActiveRoutine } from '@/stores/routine'
import { useWorkoutTemplatesStore } from '@/stores/workoutTemplates'
import { useAuthStore } from '@/stores/auth'
import { reportSignOutFailure } from '@/components/auth/reportSignOutFailure'
import { ProfileStats } from './ProfileStats'
import { RoutinesCard } from './RoutinesCard'
import { ProgramsCard } from './ProgramsCard'
import { PreferencesCard } from './PreferencesCard'
import { DataAccountCard } from './DataAccountCard'

/**
 * The Profile tab: lifetime stats, the user's routines and weekly plan, per-device
 * preferences, and data/account controls. (The user's exercises are managed from Library.) Each section is its own
 * component; this screen only lays them out and owns the shared error banner. The page is
 * long, so sections sit open on the ground under condensed headings with wide gaps between
 * them, rather than in boxes; the avatar square carries the zone hue as the one place marker.
 */
export function ProfileScreen() {
  const activeProgram = selectActiveRoutine(useRoutineStore((s) => s.routines))
  const routineCount = useWorkoutTemplatesStore((s) => s.templates.length)

  const cloudEnabled = useAuthStore((s) => s.cloudEnabled)
  const isAuthenticated = useAuthStore((s) => s.user !== null)
  const userEmail = useAuthStore((s) => s.user?.email ?? null)
  const signOut = useAuthStore((s) => s.signOut)

  const [error, setError] = useState<string | null>(null)

  const initial = userEmail ? userEmail[0]!.toUpperCase() : 'Y'
  const displayName = userEmail ?? 'You'

  return (
    <div className="space-y-12 pb-4">
      {error && (
        <div className="alert-error">
          <p className="text-red-400 text-sm">{error}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            className="btn-icon !text-red-400 hover:!text-red-300 -my-2 -mr-2 text-2xl leading-none"
            aria-label="Dismiss error"
          >
            &times;
          </button>
        </div>
      )}

      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="w-16 h-16 rounded-sm border border-zone/50 bg-zone/15 text-zone flex items-center justify-center display text-4xl flex-none"
          >
            {initial}
          </div>
          <div className="min-w-0">
            <div className="display text-3xl text-ink truncate">{displayName}</div>
            <div className="text-sm text-ink-muted mt-1.5 truncate">
              {activeProgram?.name ?? 'No active program'} · {routineCount} {routineCount === 1 ? 'routine' : 'routines'}
            </div>
          </div>
        </div>

        <ProfileStats />
      </div>

      <RoutinesCard onError={setError} />

      <ProgramsCard onError={setError} />

      <PreferencesCard />

      <DataAccountCard />

      {cloudEnabled && isAuthenticated && (
        <button className="btn-ghost w-full justify-center" onClick={() => signOut().catch(reportSignOutFailure)}>
          Sign out
        </button>
      )}
    </div>
  )
}
