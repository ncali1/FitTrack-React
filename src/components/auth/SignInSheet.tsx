import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useAuthStore } from '@/stores/auth'
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock'
import { AuthForm } from './AuthForm'
import { authModeLabel } from './authMode'
import type { AuthMode } from './authMode'

/**
 * Sign in from the Profile tab. The launch-time AuthGate is only shown until the user taps
 * "Skip for now", which is remembered on the device, so without this sheet the only way back
 * to signing in was to delete and re-add the installed app. Closes itself once signed in.
 */
export function SignInSheet({ onClose }: { onClose: () => void }) {
  useBodyScrollLock()
  const signedIn = useAuthStore((s) => s.user !== null)
  const clearError = useAuthStore((s) => s.clearError)
  const [mode, setMode] = useState<AuthMode>('signIn')

  useEffect(() => {
    if (signedIn) onClose()
  }, [signedIn, onClose])

  // A failed attempt here shouldn't leave its message on the launch screen after a sign-out.
  useEffect(() => clearError, [clearError])

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="sign-in-sheet-title">
        <div className="p-6 pb-8 pwa-safe-bottom">
          <div className="section-header mb-2">
            <h2 id="sign-in-sheet-title" className="section-title text-2xl">
              {mode === 'signUp' ? 'Create account' : mode === 'forgot' ? 'Reset password' : 'Sign in'}
            </h2>
            <button onClick={onClose} className="btn-icon" aria-label="Close">
              <X size={18} strokeWidth={2} />
            </button>
          </div>
          <p className="text-sm text-ink-muted mb-6">
            {authModeLabel(mode)}. Your workouts on this device are kept and uploaded to your account.
          </p>
          <AuthForm onModeChange={setMode} />
        </div>
      </div>
    </div>
  )
}
