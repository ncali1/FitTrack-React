/**
 * Signing in from the Profile tab: the launch-time sign-in screen is gone for good once
 * "Skip for now" is tapped, so Data & account must offer its own way in.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { User } from '@supabase/supabase-js'

vi.mock('@/services/storage', () => ({ storageService: { clearAllData: vi.fn(async () => {}) } }))
vi.mock('@/services/cloudSync', () => ({
  deleteAllCloudData: vi.fn(async () => {}),
  clearSyncQueue: vi.fn(),
  withSyncPaused: vi.fn(async (fn: () => Promise<unknown>) => fn()),
}))
vi.mock('@/stores/reloadAllStores', () => ({ reloadAllStores: vi.fn(async () => {}) }))
vi.mock('@/components/settings/BackupControls', () => ({ BackupControls: () => null }))
vi.mock('@/hooks/useStorageProtection', () => ({
  useStorageProtection: () => ({ status: null, request: vi.fn() }),
}))
vi.mock('@/services/checkForUpdate', () => ({ checkForUpdate: vi.fn(async () => 'up-to-date') }))
vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }))

import { DataAccountCard } from './DataAccountCard'
import { useAuthStore } from '@/stores/auth'
import { checkForUpdate } from '@/services/checkForUpdate'
import { toast } from 'sonner'

const INITIAL = useAuthStore.getState()
const user = { id: 'u1', email: 'me@example.com' } as User

describe('DataAccountCard: signing in from Profile', () => {
  beforeEach(() => {
    useAuthStore.setState(INITIAL, true)
    vi.clearAllMocks()
  })

  it('opens a sign-in sheet and closes it once signed in', async () => {
    const signIn = vi.fn(async () => {
      useAuthStore.setState({ user })
    })
    useAuthStore.setState({ cloudEnabled: true, user: null, signIn })
    const clicker = userEvent.setup()
    render(<DataAccountCard />)

    await clicker.click(screen.getByRole('button', { name: 'Sign in' }))
    const dialog = screen.getByRole('dialog', { name: 'Sign in' })
    expect(dialog).toBeInTheDocument()

    await clicker.type(screen.getByLabelText('Email'), 'me@example.com')
    await clicker.type(screen.getByLabelText('Password'), 'hunter22')
    await clicker.click(screen.getByRole('button', { name: 'Sign In' }))

    expect(signIn).toHaveBeenCalledWith('me@example.com', 'hunter22')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText('Synced')).toBeInTheDocument()
  })

  it('shows the error and stays open when sign-in fails', async () => {
    const signIn = vi.fn(async () => {
      useAuthStore.setState({ error: 'Invalid login credentials' })
      throw new Error('Invalid login credentials')
    })
    useAuthStore.setState({ cloudEnabled: true, user: null, signIn })
    const clicker = userEvent.setup()
    render(<DataAccountCard />)

    await clicker.click(screen.getByRole('button', { name: 'Sign in' }))
    await clicker.type(screen.getByLabelText('Email'), 'me@example.com')
    await clicker.type(screen.getByLabelText('Password'), 'wrongpw')
    await clicker.click(screen.getByRole('button', { name: 'Sign In' }))

    expect(await screen.findByText('Invalid login credentials')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('offers no sign-in when cloud sync isn’t set up', () => {
    useAuthStore.setState({ cloudEnabled: false, user: null })
    render(<DataAccountCard />)
    expect(screen.queryByRole('button', { name: 'Sign in' })).not.toBeInTheDocument()
  })

  it('offers no sign-in when already signed in', () => {
    useAuthStore.setState({ cloudEnabled: true, user })
    render(<DataAccountCard />)
    expect(screen.queryByRole('button', { name: 'Sign in' })).not.toBeInTheDocument()
  })
})

describe('DataAccountCard: check for updates', () => {
  beforeEach(() => {
    useAuthStore.setState(INITIAL, true)
    vi.clearAllMocks()
  })

  it.each([
    ['up-to-date', () => expect(toast.success).toHaveBeenCalledWith('You’re on the latest version')],
    ['updating', () => expect(vi.mocked(toast).mock.calls[0]![0]).toMatch(/update found/i)],
    ['unavailable', () => expect(vi.mocked(toast).mock.calls[0]![0]).toMatch(/couldn’t check/i)],
  ] as const)('tells the user when the check finds %s', async (result, assertToast) => {
    vi.mocked(checkForUpdate).mockResolvedValueOnce(result)
    const clicker = userEvent.setup()
    render(<DataAccountCard />)

    await clicker.click(screen.getByRole('button', { name: 'Check for updates' }))

    await waitFor(assertToast)
  })
})
