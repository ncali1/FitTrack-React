import { useCallback, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { ChevronRight } from 'lucide-react'
import { useAuthStore } from '@/stores/auth'
import { useProfileStore } from '@/stores/profile'
import { storageService } from '@/services/storage'
import { deleteAllCloudData, clearSyncQueue, withSyncPaused } from '@/services/cloudSync'
import { reloadAllStores } from '@/stores/reloadAllStores'
import { BackupControls } from '@/components/settings/BackupControls'
import { ChangePasswordModal } from '@/components/auth/ChangePasswordModal'
import { SignInSheet } from '@/components/auth/SignInSheet'
import { checkForUpdate } from '@/services/checkForUpdate'
import { useStorageProtection } from '@/hooks/useStorageProtection'

/**
 * Backup, account, and about: export/import, whether the browser is protecting this
 * device's data, cloud sync status (with a way to sign in), change password, privacy policy,
 * app version with a manual update check, and a full "delete all my data" reset. The reset sits well below the other rows and asks again
 * before acting, so it can't be reached by a stray tap while scrolling.
 */
export function DataAccountCard() {
  const cloudEnabled = useAuthStore((s) => s.cloudEnabled)
  const user = useAuthStore((s) => s.user)

  const storage = useStorageProtection()

  const [showChangePassword, setShowChangePassword] = useState(false)
  const [showSignIn, setShowSignIn] = useState(false)
  const [checkingUpdate, setCheckingUpdate] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Signed out with sync set up: the cloud copy can't be reached, so only this device is
  // cleared. Said plainly in the button and the result, not just "all data deleted" (#11).
  const deviceOnly = cloudEnabled && !user

  const closeSignIn = useCallback(() => setShowSignIn(false), [])

  const handleDeleteAll = async () => {
    setDeleting(true)
    try {
      // Sync is paused so a background sync can't write pulled records back after the
      // clear. Cloud first: if it fails we stop with the local copy intact, rather than
      // wiping this device only for the next sync to bring everything back.
      await withSyncPaused(async () => {
        if (user) await deleteAllCloudData(user.id)
        clearSyncQueue()
        await storageService.clearAllData()
      })
      await reloadAllStores()
      useProfileStore.getState().clearProfile()
      setConfirmingDelete(false)
      if (deviceOnly) {
        toast.success('Deleted from this device. Your cloud copy is unchanged: sign in and delete again to remove it.')
      } else {
        toast.success('All data deleted')
      }
    } catch (err) {
      console.error('Failed to delete all data:', err)
      toast.error('Failed to delete your data. Nothing on this device was removed.')
    } finally {
      setDeleting(false)
    }
  }

  /** For an installed app that seems stuck on an old build; normally updates happen by themselves. */
  const handleCheckForUpdate = async () => {
    setCheckingUpdate(true)
    const result = await checkForUpdate()
    setCheckingUpdate(false)
    if (result === 'updating') toast('Update found. It installs the next time you switch tabs or leave the app.')
    else if (result === 'up-to-date') toast.success('You’re on the latest version')
    else toast('Couldn’t check for updates right now. Try again when you’re online.')
  }

  /** Asks again — worth doing after installing the app, which is what usually earns a yes. */
  const handleProtectStorage = async () => {
    if ((await storage.request()) === 'protected') {
      toast.success('Your data on this device is now protected')
    } else {
      toast('Your browser hasn’t allowed this yet. Adding FitTrack to your home screen usually does it.')
    }
  }

  return (
    <section aria-labelledby="data-account-heading">
      <h2 id="data-account-heading" className="section-title mb-4">
        Data &amp; account
      </h2>

      <div className="border-t border-surface-border pt-4 pb-5">
        <span className="field-label">Backup</span>
        <BackupControls />
      </div>

      <div className="list-ruled">
        {storage.status === 'protected' && (
          <div className="list-row justify-between">
            <span className="text-base text-ink">Device storage</span>
            <span className="badge-mark">Protected</span>
          </div>
        )}

        {storage.status === 'unprotected' && (
          <div className="py-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-base text-ink">Device storage</span>
              <button onClick={handleProtectStorage} className="btn-secondary !px-4 text-xs">
                Protect
              </button>
            </div>
            <p className="text-xs text-ink-muted mt-1.5 max-w-prose">
              Not protected: your browser may clear this app’s data if the device runs low on space or the app goes
              unused. Keep a backup{cloudEnabled && !user ? ' or sign in' : ''}.
            </p>
          </div>
        )}

        {cloudEnabled && (
          <div className="list-row justify-between">
            <span className="text-base text-ink">Cloud sync</span>
            {user ? (
              <span className="badge-mark">Synced</span>
            ) : (
              <button onClick={() => setShowSignIn(true)} className="btn-secondary !px-4 text-xs">
                Sign in
              </button>
            )}
          </div>
        )}

        {cloudEnabled && user && (
          <button
            onClick={() => setShowChangePassword(true)}
            className="list-row row-press w-full justify-between text-base text-ink text-left"
          >
            Change password
            <ChevronRight size={18} strokeWidth={2} className="text-ink-faint" aria-hidden="true" />
          </button>
        )}

        <a
          href={`${import.meta.env.BASE_URL}privacy.html`}
          target="_blank"
          rel="noopener"
          className="list-row row-press justify-between text-base text-ink"
        >
          Privacy policy
          <ChevronRight size={18} strokeWidth={2} className="text-ink-faint" aria-hidden="true" />
        </a>

        <div className="list-row justify-between">
          <span className="text-base text-ink">Version</span>
          <span className="num text-sm text-ink-muted">{__APP_VERSION__}</span>
        </div>

        <button
          onClick={handleCheckForUpdate}
          disabled={checkingUpdate}
          className="list-row row-press w-full justify-between text-base text-ink text-left"
        >
          {checkingUpdate ? 'Checking for updates…' : 'Check for updates'}
          <ChevronRight size={18} strokeWidth={2} className="text-ink-faint" aria-hidden="true" />
        </button>
      </div>

      {/* Set well apart from everything above so the one irreversible action can't be hit by a stray tap. */}
      <div className="mt-12">
        {confirmingDelete ? (
          <div className="border-t-2 border-red-500 pt-4 space-y-3">
            <p className="text-sm text-ink">
              This permanently deletes every exercise, routine, program, workout, cardio session, and body weight entry, plus your profile name and photo, on this device
              {user ? ' and in your cloud account' : ''}. Export a backup first if you might want it back.
            </p>
            {deviceOnly && (
              <p className="text-xs text-ink-muted">
                You’re signed out, so this only clears this device. Anything already synced to your account stays there
                and will return when you sign in. To delete it too, sign in first.
              </p>
            )}
            <div className="flex gap-2 pt-1">
              <button
                onClick={handleDeleteAll}
                disabled={deleting}
                className="btn-danger flex-1 !bg-red-500 !text-canvas-950 !border-red-500 hover:!bg-red-400"
              >
                {deleting ? 'Deleting…' : deviceOnly ? 'Delete from this device' : 'Yes, delete everything'}
              </button>
              <button onClick={() => setConfirmingDelete(false)} disabled={deleting} className="btn-secondary flex-1">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setConfirmingDelete(true)} className="btn-danger w-full">
            Delete all my data
          </button>
        )}
      </div>

      {showSignIn && createPortal(<SignInSheet onClose={closeSignIn} />, document.body)}
      {showChangePassword &&
        createPortal(<ChangePasswordModal onClose={() => setShowChangePassword(false)} />, document.body)}
    </section>
  )
}
