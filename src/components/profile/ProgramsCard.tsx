import { useState } from 'react'
import { Pencil, Copy, X, CalendarDays, Sparkles } from 'lucide-react'
import { useRoutineStore } from '@/stores/routine'
import { RoutineBuilder } from '@/components/routine/RoutineBuilder'
import { StarterProgramsSheet } from '@/components/routine/StarterProgramsSheet'
import { InlineNameForm } from './InlineNameForm'
import type { Routine } from '@/types'

/**
 * The weekly plan: which program (a saved week, stored as a `Routine`) is active, with
 * create / rename / duplicate / delete, and the entry point to the plan builder that
 * assigns routines and exercises to each day of the active one. Programs are a ruled list
 * with a square radio mark rather than a row of chips, so the active week reads at a glance
 * and every row keeps a full-width tap target. Starter programs sit beside the plan builder
 * as the other way to get a week set up.
 */
export function ProgramsCard({ onError }: { onError: (message: string) => void }) {
  const programs = useRoutineStore((s) => s.routines)
  const createRoutine = useRoutineStore((s) => s.createRoutine)
  const renameRoutine = useRoutineStore((s) => s.renameRoutine)
  const duplicateRoutine = useRoutineStore((s) => s.duplicateRoutine)
  const deleteRoutine = useRoutineStore((s) => s.deleteRoutine)
  const setActiveRoutine = useRoutineStore((s) => s.setActiveRoutine)

  const [showPlanBuilder, setShowPlanBuilder] = useState(false)
  const [showStarters, setShowStarters] = useState(false)
  /** `'new'` while creating, a program while renaming it, `null` when the form is closed. */
  const [naming, setNaming] = useState<Routine | 'new' | null>(null)

  const handleSaveName = async (name: string) => {
    try {
      if (naming === 'new') {
        const created = await createRoutine(name)
        await setActiveRoutine(created.id)
      } else if (naming) {
        await renameRoutine(naming.id, name)
      }
      setNaming(null)
    } catch (err) {
      console.error('Failed to save program name:', err)
      onError('Failed to save program. Please try again.')
    }
  }

  const handleDuplicate = async (id: string) => {
    try {
      await duplicateRoutine(id)
    } catch (err) {
      console.error('Failed to duplicate program:', err)
      onError('Failed to duplicate program. Please try again.')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this program? This cannot be undone.')) return
    try {
      await deleteRoutine(id)
    } catch (err) {
      console.error('Failed to delete program:', err)
      onError('Failed to delete program. Please try again.')
    }
  }

  return (
    <section aria-labelledby="programs-heading">
      <div className="section-header mb-3">
        <h2 id="programs-heading" className="section-title">
          Weekly plan
        </h2>
        <button onClick={() => setNaming('new')} className="btn-ghost !px-3 -mr-3 text-xs">
          + New program
        </button>
      </div>

      <ul className="list-ruled">
        {programs.map((program) => (
          <li key={program.id} className="list-row !gap-0">
            <button
              onClick={() => setActiveRoutine(program.id)}
              aria-pressed={program.isActive}
              className="row-press flex-1 min-w-0 self-stretch flex items-center gap-3 text-left -ml-2 pl-2 pr-2"
            >
              <span
                aria-hidden="true"
                className={`flex-none w-4 h-4 rounded-sm border-2 flex items-center justify-center transition-colors ${
                  program.isActive ? 'border-accent-500' : 'border-ink-faint'
                }`}
              >
                {program.isActive && <span className="w-2 h-2 bg-accent-500" />}
              </span>
              <span
                className={`truncate text-base transition-colors ${
                  program.isActive ? 'font-semibold text-ink' : 'text-ink-muted'
                }`}
              >
                {program.name}
              </span>
            </button>
            {program.isActive && (
              <>
                <button onClick={() => setNaming(program)} className="btn-icon" aria-label="Rename program">
                  <Pencil size={16} strokeWidth={2} />
                </button>
                <button
                  onClick={() => handleDuplicate(program.id)}
                  className="btn-icon"
                  aria-label="Duplicate program"
                >
                  <Copy size={16} strokeWidth={2} />
                </button>
              </>
            )}
            {programs.length > 1 && (
              <button
                onClick={() => handleDelete(program.id)}
                className="btn-icon -mr-2.5 hover:!text-red-400"
                aria-label="Delete program"
              >
                <X size={16} strokeWidth={2} />
              </button>
            )}
          </li>
        ))}
      </ul>

      {naming && (
        <div className="pt-4">
          <InlineNameForm
            key={naming === 'new' ? 'new' : naming.id}
            label="Program name"
            initialValue={naming === 'new' ? '' : naming.name}
            onSave={handleSaveName}
            onCancel={() => setNaming(null)}
          />
        </div>
      )}

      <div className="space-y-2 mt-5">
        <button className="btn-secondary w-full" onClick={() => setShowPlanBuilder(true)}>
          <CalendarDays size={16} strokeWidth={2} />
          Manage weekly plan
        </button>
        <button className="btn-ghost w-full" onClick={() => setShowStarters(true)}>
          <Sparkles size={16} strokeWidth={2} />
          Browse starter programs
        </button>
      </div>

      {showPlanBuilder && <RoutineBuilder onClose={() => setShowPlanBuilder(false)} />}
      {showStarters && <StarterProgramsSheet onClose={() => setShowStarters(false)} />}
    </section>
  )
}
