import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const webgl = vi.hoisted(() => ({ supported: true }))
const loadFigureModel = vi.hoisted(() => vi.fn(() => Promise.resolve(new ArrayBuffer(8))))

vi.mock('@/services/webgl', () => ({ supportsWebGL: () => webgl.supported }))
vi.mock('./figureModel', () => ({ loadFigureModel }))
vi.mock('./ExercisePreview3D', () => ({ default: () => null }))

import { schedulePreview3DPreload, loadPreview3D, loadedPreview3D } from './preview3D'

describe('schedulePreview3DPreload', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    loadFigureModel.mockClear()
    webgl.supported = true
    // happy-dom has no requestIdleCallback, like Safari — exercise the timeout path.
    expect('requestIdleCallback' in window).toBe(false)
  })
  afterEach(() => vi.useRealTimers())

  it('fetches the character model once the app has gone quiet, not straight away', () => {
    schedulePreview3DPreload()
    expect(loadFigureModel).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1500)
    expect(loadFigureModel).toHaveBeenCalledTimes(1)
  })

  it('does nothing on devices without WebGL, which only ever see the 2D diagram', () => {
    webgl.supported = false
    schedulePreview3DPreload()
    vi.advanceTimersByTime(1500)
    expect(loadFigureModel).not.toHaveBeenCalled()
  })

  it('can be cancelled before it runs', () => {
    const cancel = schedulePreview3DPreload()
    cancel()
    vi.advanceTimersByTime(1500)
    expect(loadFigureModel).not.toHaveBeenCalled()
  })

  it('shares one code download between the preload and the preview', () => {
    expect(loadPreview3D()).toBe(loadPreview3D())
  })

  it('hands back the loaded module synchronously once it has arrived', async () => {
    vi.useRealTimers()
    const mod = await loadPreview3D()
    await Promise.resolve()
    expect(loadedPreview3D()).toBe(mod)
  })
})
