import { describe, it, expect, afterEach, vi } from 'vitest'
import { checkForUpdate } from './checkForUpdate'

interface FakeRegistration {
  installing: object | null
  waiting: object | null
  update: () => Promise<void>
}

/** A stand-in registration whose `update()` runs `onUpdate`, as the browser's would. */
function fakeRegistration(onUpdate: (reg: FakeRegistration) => void = () => {}): FakeRegistration {
  const reg: FakeRegistration = {
    installing: null,
    waiting: null,
    update: async () => onUpdate(reg),
  }
  return reg
}

function stubServiceWorker(registration: FakeRegistration | undefined) {
  vi.stubGlobal('navigator', {
    onLine: true,
    serviceWorker: { getRegistration: async () => registration },
  })
}

describe('checkForUpdate', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('reports updating when a newer build starts installing', async () => {
    stubServiceWorker(fakeRegistration((reg) => (reg.installing = {})))
    expect(await checkForUpdate()).toBe('updating')
  })

  it('reports up to date when nothing new is found', async () => {
    stubServiceWorker(fakeRegistration())
    expect(await checkForUpdate()).toBe('up-to-date')
  })

  it('reports unavailable without a service worker (native app, dev server)', async () => {
    stubServiceWorker(undefined)
    expect(await checkForUpdate()).toBe('unavailable')
  })

  it('reports unavailable instead of throwing when the check fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    stubServiceWorker(
      fakeRegistration(() => {
        throw new Error('offline')
      }),
    )
    expect(await checkForUpdate()).toBe('unavailable')
  })
})
