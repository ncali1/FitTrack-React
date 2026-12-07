import { describe, it, expect, vi, afterEach } from 'vitest'

vi.mock('@/assets/models/exercise-figure.glb?url', () => ({ default: '/figure.glb' }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('loadFigureModel', () => {
  it('downloads the model once and shares it', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(new ArrayBuffer(4))))
    vi.stubGlobal('fetch', fetchMock)
    const { loadFigureModel } = await import('./figureModel')

    const [a, b] = await Promise.all([loadFigureModel(), loadFigureModel()])
    expect(a).toBe(b)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('tries again after a failed download instead of keeping the failure', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(new ArrayBuffer(4)))
    vi.stubGlobal('fetch', fetchMock)
    const { loadFigureModel } = await import('./figureModel')

    await expect(loadFigureModel()).rejects.toThrow('HTTP 503')
    await expect(loadFigureModel()).resolves.toBeInstanceOf(ArrayBuffer)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
