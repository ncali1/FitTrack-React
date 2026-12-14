/** Unit tests for the profile store: name trimming and capping, photo, clearing, persistence. */
import { describe, it, expect, beforeEach } from 'vitest'
import { useProfileStore, resolveDisplayName, MAX_DISPLAY_NAME_LENGTH } from './profile'

const INITIAL_STATE = useProfileStore.getState()

describe('useProfileStore', () => {
  beforeEach(() => {
    localStorage.clear()
    useProfileStore.setState(INITIAL_STATE, true)
  })

  it('starts with no name and no photo', () => {
    expect(useProfileStore.getState().displayName).toBe('')
    expect(useProfileStore.getState().avatar).toBeNull()
  })

  it('trims the name and caps its length', () => {
    useProfileStore.getState().setDisplayName('  Nick  ')
    expect(useProfileStore.getState().displayName).toBe('Nick')

    useProfileStore.getState().setDisplayName('x'.repeat(100))
    expect(useProfileStore.getState().displayName).toHaveLength(MAX_DISPLAY_NAME_LENGTH)
  })

  it('persists the name and photo to localStorage', () => {
    useProfileStore.getState().setDisplayName('Nick')
    useProfileStore.getState().setAvatar('data:image/jpeg;base64,abc')
    const saved = JSON.parse(localStorage.getItem('fittrack-profile')!).state
    expect(saved.displayName).toBe('Nick')
    expect(saved.avatar).toBe('data:image/jpeg;base64,abc')
  })

  it('clearProfile forgets both', () => {
    useProfileStore.getState().setDisplayName('Nick')
    useProfileStore.getState().setAvatar('data:image/jpeg;base64,abc')
    useProfileStore.getState().clearProfile()
    expect(useProfileStore.getState().displayName).toBe('')
    expect(useProfileStore.getState().avatar).toBeNull()
  })
})

describe('resolveDisplayName', () => {
  it('prefers the chosen name, then the email, then "You"', () => {
    expect(resolveDisplayName('Nick', 'a@b.com')).toBe('Nick')
    expect(resolveDisplayName('  ', 'a@b.com')).toBe('a@b.com')
    expect(resolveDisplayName('', null)).toBe('You')
  })
})
