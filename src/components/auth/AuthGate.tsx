import { useState } from 'react'
import { ZoneArt } from '@/components/layout/ZoneArt'
import { BrandMark } from '@/components/layout/BrandLogo'
import { AuthForm } from './AuthForm'
import { authModeLabel } from './authMode'
import type { AuthMode } from './authMode'

/**
 * Sign-in / sign-up / forgot-password screen shown when cloud sync is configured but
 * the user isn't authenticated yet. Offers a "Skip for now" escape hatch so the app
 * remains usable in local-only mode without an account.
 *
 * Renders outside the main Layout, so it lays the Home zone's lit ground and plate drawing
 * itself and sets the form open on that ground, low on the screen within thumb reach.
 */
export function AuthGate({ onSkip }: { onSkip: () => void }) {
  const [mode, setMode] = useState<AuthMode>('signIn')

  return (
    <div className="zone relative min-h-screen flex flex-col pwa-safe-top pwa-safe-bottom">
      <div className="zone-ground" aria-hidden="true" />
      <ZoneArt kind="plate" />
      <div className="relative flex-1 flex flex-col justify-end w-full max-w-sm mx-auto px-6 pt-40 pb-8">
        <div className="mb-8">
          <BrandMark className="w-20 h-auto mb-5 -ml-1" />
          <h1 className="page-title !mb-0">FitTrack</h1>
          <p className="text-base text-ink-muted mt-5">{authModeLabel(mode)}</p>
        </div>

        <AuthForm onModeChange={setMode} />

        <div className="rule mt-6" />
        <button onClick={onSkip} className="btn-ghost w-full mt-3 normal-case tracking-normal font-medium">
          Skip for now — use this device only
        </button>

        <a
          href={`${import.meta.env.BASE_URL}privacy.html`}
          target="_blank"
          rel="noopener"
          className="block w-full mt-1 py-3 text-center text-xs text-ink-faint hover:text-ink-muted"
        >
          Privacy Policy
        </a>
      </div>
    </div>
  )
}
