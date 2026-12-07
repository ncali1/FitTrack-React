import { X, Plus } from 'lucide-react'
import type { Exercise, WorkoutTemplate } from '@/types'

const toggleClass = (active: boolean) => `chip min-h-11 px-3.5${active ? ' chip-on' : ''}`

/** An assigned item: a square tag whose remove button is its own full-height tap target. */
const tagClass = 'inline-flex items-stretch min-h-10 rounded-sm border text-sm'
const tagRemoveClass =
  'flex items-center justify-center w-10 text-ink-faint hover:text-ink active:bg-surface-hover transition-colors'

/**
 * One day in the plan builder: tags for the routines and individual exercises assigned to
 * it (each removable), and expandable toggle-grids of every routine and of the whole
 * exercise library to add more. Days are open blocks under a hairline (`.card`), headed by
 * the day name in condensed caps, so the week reads as one log page rather than seven boxes.
 */
export function DayPlanCard({
  label,
  assignedTemplates,
  assignedExercises,
  allTemplates,
  allExercises,
  expanded,
  onToggleExpand,
  onAddTemplate,
  onRemoveTemplate,
  onAdd,
  onRemove,
}: {
  label: string
  assignedTemplates: WorkoutTemplate[]
  /** Exercises assigned to this day individually, not counting those inside its routines. */
  assignedExercises: Exercise[]
  allTemplates: WorkoutTemplate[]
  allExercises: Exercise[]
  expanded: boolean
  onToggleExpand: () => void
  onAddTemplate: (templateId: string) => void
  onRemoveTemplate: (templateId: string) => void
  onAdd: (exerciseId: string) => void
  onRemove: (exerciseId: string) => void
}) {
  const assignedIds = new Set(assignedExercises.map((ex) => ex.id))
  const assignedTemplateIds = new Set(assignedTemplates.map((t) => t.id))
  const isRestDay = assignedExercises.length === 0 && assignedTemplates.length === 0

  return (
    <div className="card py-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="display text-2xl text-ink">{label}</span>
        <button
          onClick={onToggleExpand}
          aria-expanded={expanded}
          className={expanded ? 'btn-secondary !px-4 text-xs' : 'btn-ghost !px-3 -mr-3 text-xs'}
        >
          {expanded ? (
            'Done'
          ) : (
            <>
              <Plus size={14} strokeWidth={2.5} />
              Add
            </>
          )}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {assignedTemplates.map((template) => (
          <span key={template.id} className={`${tagClass} border-ink-faint text-ink font-semibold`}>
            <span className="flex items-center pl-3">
              {template.name} · {template.exerciseIds.length}
            </span>
            <button
              onClick={() => onRemoveTemplate(template.id)}
              aria-label={`Remove routine ${template.name}`}
              className={tagRemoveClass}
            >
              <X size={14} strokeWidth={2.5} />
            </button>
          </span>
        ))}
        {assignedExercises.map((ex) => (
          <span key={ex.id} className={`${tagClass} border-surface-border text-ink-muted`}>
            <span className="flex items-center pl-3">{ex.name}</span>
            <button onClick={() => onRemove(ex.id)} aria-label={`Remove ${ex.name}`} className={tagRemoveClass}>
              <X size={14} strokeWidth={2.5} />
            </button>
          </span>
        ))}
        {isRestDay && <span className="eyebrow !text-ink-faint">Rest day</span>}
      </div>

      {expanded && (
        <div className="space-y-4 pt-3 border-t border-surface-border">
          <div>
            <span className="field-label">Routines</span>
            <div className="flex flex-wrap gap-1.5">
              {allTemplates.length === 0 ? (
                <span className="text-sm text-ink-faint">No routines yet — create one in Profile.</span>
              ) : (
                allTemplates.map((template) => {
                  const active = assignedTemplateIds.has(template.id)
                  return (
                    <button
                      key={template.id}
                      onClick={() => (active ? onRemoveTemplate(template.id) : onAddTemplate(template.id))}
                      aria-pressed={active}
                      className={toggleClass(active)}
                    >
                      {template.name}
                    </button>
                  )
                })
              )}
            </div>
          </div>

          <div>
            <span className="field-label">Single exercises</span>
            <div className="flex flex-wrap gap-1.5">
              {allExercises.length === 0 ? (
                <span className="text-sm text-ink-faint">No exercises yet — add some from Library first.</span>
              ) : (
                allExercises.map((ex) => {
                  const active = assignedIds.has(ex.id)
                  return (
                    <button
                      key={ex.id}
                      onClick={() => (active ? onRemove(ex.id) : onAdd(ex.id))}
                      aria-pressed={active}
                      className={toggleClass(active)}
                    >
                      {ex.name}
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
