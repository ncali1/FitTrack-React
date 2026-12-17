import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuthStore } from '@/stores/auth'
import type { AuthMode } from './authMode'

/**
 * The sign-in / sign-up / forgot-password forms. Shared by the launch-time AuthGate and
 * the Profile tab's sign-in sheet, so a user who skipped the gate (or whose build never
 * showed it) can still sign in later without reinstalling the app.
 */
export function AuthForm({ onModeChange }: { onModeChange?: (mode: AuthMode) => void }) {
  const error = useAuthStore((s) => s.error)
  const clearError = useAuthStore((s) => s.clearError)
  const signIn = useAuthStore((s) => s.signIn)
  const signUp = useAuthStore((s) => s.signUp)
  const sendPasswordReset = useAuthStore((s) => s.sendPasswordReset)

  const [mode, setMode] = useState<AuthMode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  const switchMode = (next: AuthMode) => {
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

  useEffect(() => {
    onModeChange?.(mode)
  }, [mode, onModeChange])

  return (
    <>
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
    </p>    </>
  )
}
