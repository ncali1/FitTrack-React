import { useAuthStore } from '@/stores/auth'
import { ZoneArt } from '@/components/layout/ZoneArt'
import { SetNewPasswordForm } from './SetNewPasswordForm'

/**
 * Full-screen gate shown when the user has followed a "forgot password" email link
 * (Supabase's PASSWORD_RECOVERY auth event). Blocks access to the rest of the app until
 * a new password is set, then hands off to the normal authenticated flow. Like AuthGate it
 * renders outside the Layout, so it draws the Home zone's ground and plate itself.
 */
export function PasswordRecoveryGate() {
  const exitPasswordRecovery = useAuthStore((s) => s.exitPasswordRecovery)

  return (
    <div className="zone relative min-h-screen flex flex-col pwa-safe-top pwa-safe-bottom">
      <div className="zone-ground" aria-hidden="true" />
      <ZoneArt kind="plate" />
      <div className="relative flex-1 flex flex-col justify-end w-full max-w-sm mx-auto px-6 pt-40 pb-8">
        <div className="mb-8">
          <h1 className="page-title !mb-0 max-w-[10ch]">Set a new password</h1>
          <p className="text-base text-ink-muted mt-5">
            You followed a password reset link. Choose a new password to finish.
          </p>
        </div>

        <SetNewPasswordForm onDone={exitPasswordRecovery} />
      </div>
    </div>
  )
}
