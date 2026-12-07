import { useState } from 'react'
import type { FormEvent } from 'react'
import { useAuthStore } from '@/stores/auth'
import { ZoneArt } from '@/components/layout/ZoneArt'
import { BrandMark } from '@/components/layout/BrandLogo'

type Mode = 'signIn' | 'signUp' | 'forgot'

/**
 * Sign-in / sign-up / forgot-password screen shown when cloud sync is configured but
 * the user isn't authenticated yet. Offers a "Skip for now" escape hatch so the app
 * remains usable in local-only mode without an account.
 *
 * Renders outside the main Layout, so it lays the Home zone's lit ground and plate drawing
 * itself and sets the form open on that ground, low on the screen within thumb reach.
 */
export function AuthGate({ onSkip }: { onSkip: () => void }) {
  const error = useAuthStore((s) => s.error)
  const clearError = useAuthStore((s) => s.clearError)
  const signIn = useAuthStore((s) => s.signIn)
  const signUp = useAuthStore((s) => s.signUp)
  const sendPasswordReset = useAuthStore((s) => s.sendPasswordReset)

  const [mode, setMode] = useState<Mode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  const modeLabel =
    mode === 'forgot'
      ? 'Reset your password'
      : mode === 'signUp'
        ? 'Create an account to sync across devices'
        : 'Sign in to sync your data'

  const switchMode = (next: Mode) => {
    setMode(next)
    clearError()
    setInfoMessage(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setInfoMessage(null)
    try {
      if (mode === 'signIn') {
        await signIn(email, password)
      } else {
        await signUp(email, password)
        setInfoMessage('Check your email to confirm your account, then sign in.')
        setMode('signIn')
      }
    } catch {
      // authStore.error already holds the message
    } finally {
      setSubmitting(false)
    }
  }

  /**
   * Sends a password-reset email for the entered address, then shows a confirmation
   * message. Always shows the same message regardless of whether the email exists, so
   * as not to leak which addresses have accounts.
   */
  const submitForgotPassword = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setInfoMessage(null)
    try {
      await sendPasswordReset(email)
      setInfoMessage("If that email has an account, we've sent a reset link. Check your inbox.")
    } catch {
      // authStore.error already holds the message
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="zone relative min-h-screen flex flex-col pwa-safe-top pwa-safe-bottom">
      <div className="zone-ground" aria-hidden="true" />
      <ZoneArt kind="plate" />
      <div className="relative flex-1 flex flex-col justify-end w-full max-w-sm mx-auto px-6 pt-40 pb-8">
        <div className="mb-8">
          <BrandMark className="w-20 h-auto mb-5 -ml-1" />
          <h1 className="page-title !mb-0">FitTrack</h1>
          <p className="text-base text-ink-muted mt-5">{modeLabel}</p>
        </div>

        {mode !== 'forgot' ? (
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label htmlFor="email" className="field-label">
                Email
              </label>
              <input
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                required
                autoComplete="email"
                className="field-input"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="field-label">
                Password
              </label>
              <input
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                required
                minLength={6}
                autoComplete="current-password"
                className="field-input"
                placeholder="••••••••"
              />
              {mode === 'signIn' && (
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="min-h-11 -mb-3 text-sm text-ink-muted hover:text-ink"
                >
                  Forgot password?
                </button>
              )}
            </div>

            {error && (
              <div className="alert-error">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}
            {infoMessage && (
              <p role="status" className="border-l-2 border-mark-500 pl-3 text-mark-500 text-sm">
                {infoMessage}
              </p>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full min-h-13 text-base">
              {submitting ? 'Please wait…' : mode === 'signIn' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        ) : (
          <form onSubmit={submitForgotPassword} className="space-y-5">
            <div>
              <label htmlFor="reset-email" className="field-label">
                Email
              </label>
              <input
                id="reset-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                required
                autoComplete="email"
                className="field-input"
                placeholder="you@example.com"
              />
              <p className="text-xs text-ink-muted mt-1.5">We'll send a link to reset your password.</p>
            </div>

            {error && (
              <div className="alert-error">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}
            {infoMessage && (
              <p role="status" className="border-l-2 border-mark-500 pl-3 text-mark-500 text-sm">
                {infoMessage}
              </p>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full min-h-13 text-base">
              {submitting ? 'Sending…' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className="text-sm text-ink-muted mt-6 flex items-center flex-wrap gap-x-1.5">
          {mode === 'signIn' ? (
            <>
              Don't have an account?{' '}
              <button onClick={() => switchMode('signUp')} className="min-h-11 text-accent-400 font-semibold uppercase tracking-wide hover:text-accent-500">
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button onClick={() => switchMode('signIn')} className="min-h-11 text-accent-400 font-semibold uppercase tracking-wide hover:text-accent-500">
                Sign in
              </button>
            </>
          )}
        </p>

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
