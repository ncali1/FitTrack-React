import { useState } from 'react'
import { Check, X } from 'lucide-react'
import type { Exercise } from '@/types'

/**
 * Pre-session step for organizing pending exercises into supersets before starting a
 * guided workout: tap 2+ ungrouped exercises then "Group selected" to combine them into
 * one superset (logged back-to-back with no rest between members — only after the whole
 * group). Everything starts as its own singleton group, so skipping this entirely and
 * hitting "Start session" reproduces today's plain one-at-a-time behavior exactly.
 *
 * Laid out as a ruled list of tick rows rather than chips, so long exercise names stay on
 * one readable line and a formed superset reads as one bracketed row.
 */
export function SessionGroupPicker({
  exercises,
  onStart,
  onCancel,
}: {
  exercises: Exercise[]
  onStart: (groups: Exercise[][]) => void
  onCancel: () => void
}) {
  const [groups, setGroups] = useState<Exercise[][]>(() => exercises.map((ex) => [ex]))
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const toggleSelect = (exerciseId: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(exerciseId)) next.delete(exerciseId)
      else next.add(exerciseId)
      return next
    })
  }

  const groupSelected = () => {
    if (selected.size < 2) return
    setGroups((prev) => {
      const chosen: Exercise[] = []
      const remaining: Exercise[][] = []
      for (const group of prev) {
        if (group.length === 1 && selected.has(group[0]!.id)) {
          chosen.push(group[0]!)
        } else {
          remaining.push(group)
        }
      }
      return [...remaining, chosen]
    })
    setSelected(new Set())
  }

  const ungroup = (group: Exercise[]) => {
    setGroups((prev) => {
      const index = prev.indexOf(group)
      if (index === -1) return prev
      const singles = group.map((ex) => [ex])
      return [...prev.slice(0, index), ...singles, ...prev.slice(index + 1)]
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="display text-4xl leading-[0.9] text-ink">Organize your session</h3>
          <p className="text-ink-muted text-sm mt-2">
            Optionally group exercises into supersets — logged back-to-back, resting only after the group.
          </p>
        </div>
        <button onClick={onCancel} className="btn-icon flex-none -mr-2" aria-label="Cancel">
          <X size={20} strokeWidth={2} />
        </button>
      </div>

      <ul className="list-ruled">
        {groups.map((group, i) =>
          group.length === 1 ? (
            <li key={group[0]!.id}>
              <button
                onClick={() => toggleSelect(group[0]!.id)}
                aria-pressed={selected.has(group[0]!.id)}
                className="list-row row-press w-full text-left"
              >
                <span
                  className={
                    selected.has(group[0]!.id)
                      ? 'w-6 h-6 flex-none rounded-sm border-2 border-accent-500 bg-accent-500 text-canvas-950 flex items-center justify-center transition-colors'
                      : 'w-6 h-6 flex-none rounded-sm border-2 border-surface-border transition-colors'
                  }
                  aria-hidden="true"
                >
                  {selected.has(group[0]!.id) && <Check size={14} strokeWidth={3} />}
                </span>
                <span className="display text-xl text-ink flex-1 min-w-0">{group[0]!.name}</span>
              </button>
            </li>
          ) : (
            <li key={`group-${i}`} className="relative py-3.5 pl-4">
              <span className="absolute left-0 top-3.5 bottom-3.5 w-[3px] bg-zone" aria-hidden="true" />
              <div className="flex items-center justify-between gap-3">
                <span className="eyebrow text-zone">Superset</span>
                <button onClick={() => ungroup(group)} className="btn-ghost -mr-3 text-xs">
                  Ungroup
                </button>
              </div>
              <p className="display text-xl text-ink">{group.map((ex) => ex.name).join(' + ')}</p>
            </li>
          )
        )}
      </ul>

      {selected.size >= 2 && (
        <button className="btn-secondary w-full" onClick={groupSelected}>
          Group selected ({selected.size})
        </button>
      )}

      <button className="btn-primary w-full min-h-14 text-base" onClick={() => onStart(groups)}>
        Start session
      </button>
    </div>
  )
}
