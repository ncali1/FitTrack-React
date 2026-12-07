import figureUrl from '@/assets/models/exercise-figure.glb?url'

let model: Promise<ArrayBuffer> | null = null

/**
 * The 3D character's GLB bytes, fetched once per session and shared by the live preview
 * and the Library grid's snapshots, so neither pays for the download twice. Each caller
 * parses its own copy, because muscle painting writes into the geometry. A failed fetch
 * isn't kept, so the next caller tries again.
 */
export function loadFigureModel(): Promise<ArrayBuffer> {
  if (!model) {
    model = fetch(figureUrl).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.arrayBuffer()
    })
    model.catch(() => {
      model = null
    })
  }
  return model
}
