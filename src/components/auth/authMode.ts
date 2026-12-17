export type AuthMode = 'signIn' | 'signUp' | 'forgot'

/** The line above the form, saying what the current mode is for. */
export function authModeLabel(mode: AuthMode) {
  return mode === 'forgot'
    ? 'Reset your password'
    : mode === 'signUp'
      ? 'Create an account to sync across devices'
      : 'Sign in to sync your data'
}
