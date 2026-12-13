import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { useRoutineStore, selectActiveRoutine } from '@/stores/routine'
import { useWorkoutTemplatesStore } from '@/stores/workoutTemplates'
import { useAuthStore } from '@/stores/auth'
import { reportSignOutFailure } from '@/components/auth/reportSignOutFailure'
import { ProfileStats } from './ProfileStats'
import { RoutinesCard } from './RoutinesCard'
import { ProgramsCard } from './ProgramsCard'
import { PreferencesCard } from './PreferencesCard'
import { DataAccountCard } from './DataAccountCard'
import { ProfileAvatar } from './ProfileAvatar'
import { EditProfileSheet } from './EditProfileSheet'
import { useProfileStore, resolveDisplayName } from '@/stores/profile'

/**
 * The Profile tab: lifetime stats, the user's routines and weekly plan, per-device
 * preferences, and data/account controls. (The user's exercises are managed from Library.) Each section is its own
 * component; this screen only lays them out and owns the shared error banner. The page is
 * long, so sections sit open on the ground under condensed headings with wide gaps between
 * them, rather than in boxes; the avatar square carries the zone hue as the one place marker.
 * The header shows the user's chosen name and photo, falling back to the account email; tapping
 * it opens the sheet that edits them.
 */
export function ProfileScreen() {
  const activeProgram = selectActiveRoutine(useRoutineStore((s) => s.routines))
  const routineCount = useWorkoutTemplatesStore((s) => s.templates.length)

  const cloudEnabled = useAuthStore((s) => s.cloudEnabled)
  const isAuthenticated = useAuthStore((s) => s.user !== null)
  const userEmail = useAuthStore((s) => s.user?.email ?? null)
  const signOut = useAuthStore((s) => s.signOut)

  const chosenName = useProfileStore((s) => s.displayName)
  const avatar = useProfileStore((s) => s.avatar)

  const [error, setError] = useState<string | null>(null)
  const [editingProfile, setEditingProfile] = useState(false)

  const displayName = resolveDisplayName(chosenName, userEmail)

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
        <button
          type="button"
          onClick={() => setEditingProfile(true)}
          aria-label={`Edit profile: ${displayName}`}
          className="row-press w-full flex items-center gap-4 text-left -mx-2 px-2 py-1"
        >
          <ProfileAvatar name={displayName} avatar={avatar} />
          <div className="min-w-0 flex-1">
            <div className="display text-3xl text-ink truncate">{displayName}</div>
            <div className="text-sm text-ink-muted mt-1.5 truncate">
              {activeProgram?.name ?? 'No active program'} · {routineCount} {routineCount === 1 ? 'routine' : 'routines'}
            </div>
          </div>
          <Pencil size={16} strokeWidth={2} className="flex-none text-ink-faint" aria-hidden="true" />
        </button>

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

      {editingProfile && <EditProfileSheet email={userEmail} onClose={() => setEditingProfile(false)} />}
    </div>
  )
}
