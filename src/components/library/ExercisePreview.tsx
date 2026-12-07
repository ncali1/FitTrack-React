import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import type { ComponentProps, ComponentType } from 'react'
import type { MovementPattern } from '@/utils/muscleRegions'
import type { ExerciseMove } from '@/utils/exercisePoses'
import { supportsWebGL } from '@/services/webgl'
import { MuscleBodyDiagram } from './MuscleBodyDiagram'
import { loadPreview3D, loadedPreview3D } from './preview3D'
import type Preview3DComponent from './ExercisePreview3D'

type Preview3DProps = ComponentProps<typeof Preview3DComponent>

/** Stands in for the 3D chunk when it couldn't be fetched, reporting it like a renderer failure. */
function LoadFailed({ onError }: Preview3DProps) {
  useEffect(onError, [onError])
  return null
}

// three.js is several hundred KB, so the 3D preview is its own chunk — preloaded once the
// app is idle (see preview3D.ts), else fetched when a preview is first opened. A failed
// fetch degrades to the 2D diagram instead of throwing.
const ExercisePreview3D = lazy<ComponentType<Preview3DProps>>(() =>
  loadPreview3D().catch((err: unknown) => {
    console.error('Failed to load the 3D preview:', err)
    return { default: LoadFailed }
  })
)

/**
 * The best available exercise preview: a 3D character looping the movement when the
 * device can draw WebGL — standing still on the turntable for a custom exercise with no
 * movement pattern — otherwise the 2D MuscleBodyDiagram (also shown while the 3D chunk loads).
 * Unframed: the renderer is transparent, so the figure stands on whatever ground the caller
 * gives it rather than in a box of its own.
 */
export function ExercisePreview({
  targetMuscleGroups,
  pattern,
  move,
}: {
  targetMuscleGroups: string[]
  pattern?: MovementPattern
  /** The exercise's own 3D movement, when it has one; otherwise its pattern's. */
  move?: ExerciseMove
}) {
  const [failed, setFailed] = useState(false)
  const handleError = useCallback(() => setFailed(true), [])
  const diagram = <MuscleBodyDiagram targetMuscleGroups={targetMuscleGroups} pattern={pattern} />

  if (failed || !supportsWebGL()) return <div className="py-6">{diagram}</div>

  // Already preloaded: render it directly, skipping lazy's suspend-and-wait (see preview3D).
  const Preview3D = loadedPreview3D()?.default ?? ExercisePreview3D

  return (
    <div
      role="img"
      aria-label="3D preview of the movement, with the targeted muscles highlighted"
      className="h-72 overflow-hidden"
    >
      <Suspense fallback={<div className="h-full flex items-center justify-center">{diagram}</div>}>
        <Preview3D pattern={move ?? pattern ?? 'stand'} targetMuscleGroups={targetMuscleGroups} onError={handleError} />
      </Suspense>
    </div>
  )
}
