import { describe, it, expect, beforeEach, vi } from 'vitest'
import { reloadWhenSafe } from './reloadWhenSafe'
import { RESUME_TAB_KEY, takeResumeTab } from './resumeTab'
import { useUIStore } from '@/stores/ui'

const INITIAL = useUIStore.getState()

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
}

describe('reloadWhenSafe', () => {
  beforeEach(() => {
    useUIStore.setState(INITIAL, true)
    sessionStorage.clear()
    setVisibility('visible')
  })

  it('reloads straight away when the app is already in the background', () => {
    setVisibility('hidden')
    const reload = vi.fn()
    reloadWhenSafe(reload)
    expect(reload).toHaveBeenCalledOnce()
  })

  it('waits while the user is on screen, then reloads when they leave the app', () => {
    const reload = vi.fn()
    reloadWhenSafe(reload)
    expect(reload).not.toHaveBeenCalled()

    setVisibility('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(reload).toHaveBeenCalledOnce()
  })

  it('reloads on a tab switch and reopens the tab that was tapped', () => {
    const reload = vi.fn()
    reloadWhenSafe(reload)

    useUIStore.getState().setActiveTab('progress')

    expect(reload).toHaveBeenCalledOnce()
    expect(takeResumeTab()).toBe('progress')
    expect(sessionStorage.getItem(RESUME_TAB_KEY)).toBeNull()
  })

  it('does nothing on screen changes when no update is waiting', () => {
    const reload = vi.fn()
    reloadWhenSafe(reload)
    useUIStore.getState().setActiveTab('train')
    reload.mockClear()

    useUIStore.getState().setActiveTab('home')
    setVisibility('hidden')
    document.dispatchEvent(new Event('visibilitychange'))

    expect(reload).not.toHaveBeenCalled()
  })
})
