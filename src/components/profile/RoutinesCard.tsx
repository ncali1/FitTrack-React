import { useState } from 'react'
import { Pencil, Copy, X } from 'lucide-react'
import { useWorkoutTemplatesStore } from '@/stores/workoutTemplates'
import { useRoutineStore, selectActiveRoutine } from '@/stores/routine'
import { RoutineEditor } from '@/components/routine/RoutineEditor'
import { InlineNameForm } from './InlineNameForm'
import type { WorkoutTemplate } from '@/types'

const DAY_ABBREVIATIONS: [day: string, label: string][] = [
  ['monday', 'Mon'],
  ['tuesday', 'Tue'],
  ['wednesday', 'Wed'],
  ['thursday', 'Thu'],
  ['friday', 'Fri'],
  ['saturday', 'Sat'],
  ['sunday', 'Sun'],
]

/**
 * The user's routines — reusable named exercise lists (`WorkoutTemplate`s) — with create,
 * edit, duplicate, and delete. Each row shows how many exercises it holds and which days
 * of the active program it is scheduled on; scheduling itself happens in the weekly plan.
 */
export function RoutinesCard({ onError }: { onError: (message: string) => void }) {
  const templates = useWorkoutTemplatesStore((s) => s.templates)
  const createTemplate = useWorkoutTemplatesStore((s) => s.createTemplate)
  const duplicateTemplate = useWorkoutTemplatesStore((s) => s.duplicateTemplate)
  const deleteTemplate = useWorkoutTemplatesStore((s) => s.deleteTemplate)
  const activeProgram = selectActiveRoutine(useRoutineStore((s) => s.routines))

  const [showNameForm, setShowNameForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const scheduledDays = (template: WorkoutTemplate) =>
    DAY_ABBREVIATIONS.filter(([day]) => activeProgram?.weeklyTemplates?.[day]?.includes(template.id)).map(
      ([, label]) => label
    )

  const handleCreate = async (name: string) => {
    try {
      const created = await createTemplate(name)
      setShowNameForm(false)
      setEditingId(created.id)
    } catch (err) {
      console.error('Failed to create routine:', err)
      onError('Failed to create routine. Please try again.')
    }
  }

  const handleDuplicate = async (id: string) => {
    try {
      await duplicateTemplate(id)
    } catch (err) {
      console.error('Failed to duplicate routine:', err)
      onError('Failed to duplicate routine. Please try again.')
    }
  }

  const handleDelete = async (template: WorkoutTemplate) => {
    const days = scheduledDays(template)
    const warning = days.length > 0 ? ` It will also be removed from ${days.join(', ')}.` : ''
    if (!confirm(`Delete "${template.name}"?${warning} This cannot be undone.`)) return
    try {
      await deleteTemplate(template.id)
    } catch (err) {
      console.error('Failed to delete routine:', err)
      onError('Failed to delete routine. Please try again.')
    }
  }

  return (
    <section aria-labelledby="routines-heading">
      <div className="section-header mb-3">
        <h2 id="routines-heading" className="section-title">
          Routines
        </h2>
        <button onClick={() => setShowNameForm(true)} className="btn-ghost !px-3 -mr-3 text-xs">
          + New routine
        </button>
      </div>

      {templates.length === 0 && !showNameForm && (
        <p className="text-sm text-ink-muted max-w-prose border-t border-surface-border pt-4">
          A routine is a set of exercises you do together, like “Push Day”. Create one, then assign it to any day in
          your weekly plan or start it from Train.
        </p>
      )}

      {templates.length > 0 && (
        <ul className="list-ruled">
          {templates.map((template) => {
            const days = scheduledDays(template)
            const count = template.exerciseIds.length
            return (
              <li key={template.id} className="list-row !gap-0">
                <button
                  onClick={() => setEditingId(template.id)}
                  className="row-press flex-1 min-w-0 self-stretch text-left flex flex-col justify-center pr-2 -ml-2 pl-2"
                >
                  <div className="text-base font-semibold text-ink truncate">{template.name}</div>
                  <div className="num text-xs text-ink-muted mt-0.5">
                    {count} {count === 1 ? 'exercise' : 'exercises'}
                    {days.length > 0 && ` · ${days.join(', ')}`}
                  </div>
                </button>
                <button
                  onClick={() => setEditingId(template.id)}
                  className="btn-icon"
                  aria-label={`Edit ${template.name}`}
                >
                  <Pencil size={16} strokeWidth={2} />
                </button>
                <button
                  onClick={() => handleDuplicate(template.id)}
                  className="btn-icon"
                  aria-label={`Duplicate ${template.name}`}
                >
                  <Copy size={16} strokeWidth={2} />
                </button>
                <button
                  onClick={() => handleDelete(template)}
                  className="btn-icon -mr-2.5 hover:!text-red-400"
                  aria-label={`Delete ${template.name}`}
                >
                  <X size={16} strokeWidth={2} />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {showNameForm && (
        <div className={templates.length > 0 ? 'pt-4' : 'border-t border-surface-border pt-4'}>
          <InlineNameForm label="Routine name" onSave={handleCreate} onCancel={() => setShowNameForm(false)} />
        </div>
      )}

      {editingId && <RoutineEditor templateId={editingId} onClose={() => setEditingId(null)} />}
    </section>
  )
}
