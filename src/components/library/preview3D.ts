import { supportsWebGL } from '@/services/webgl'
import { loadFigureModel } from './figureModel'

type Preview3DModule = typeof import('./ExercisePreview3D')

let chunk: Promise<Preview3DModule> | null = null
let loaded: Preview3DModule | null = null

/**
 * The 3D preview's code chunk (three.js is several hundred KB), fetched once and shared by
 * the preview itself and the background preload below. A failed fetch isn't kept, so
 * opening a preview later tries again.
 */
export function loadPreview3D(): Promise<Preview3DModule> {
  if (!chunk) {
    chunk = import('./ExercisePreview3D')
    chunk.then(
      (mod) => {
        loaded = mod
      },
      () => {
        chunk = null
      }
    )
  }
  return chunk
}

/**
 * The 3D preview's module if it has already arrived, else `null`. ExercisePreview renders it
 * directly when it's here rather than through React.lazy, because lazy suspends on first
 * render even for a chunk that has already loaded, and React then holds the fallback for
 * ~300ms — most of the remaining delay on the first preview of a session.
 */
export function loadedPreview3D(): Preview3DModule | null {
  return loaded
}

/**
 * Fetches the 3D preview's code and character model once the app has gone quiet, so the
 * first exercise someone opens shows the figure straight away instead of waiting on
 * three.js to download and start up (~0.7s on a fast laptop, several times that on a
 * phone). Skipped where WebGL can't draw, since those devices only ever see the 2D
 * diagram. Failures are left for the preview to report when it's actually opened.
 * Returns a cancel function for effect cleanup.
 */
export function schedulePreview3DPreload(): () => void {
  const preload = () => {
    if (!supportsWebGL()) return
    loadPreview3D().catch(() => {})
    loadFigureModel().catch(() => {})
  }
  // Safari has no requestIdleCallback; a short timeout keeps it off the startup path there.
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(preload, { timeout: 3000 })
    return () => window.cancelIdleCallback(id)
  }
  const id = setTimeout(preload, 1500)
  return () => clearTimeout(id)
}
