import { useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock'
import { STARTER_PROGRAMS } from '@/data/starterPrograms'
import type { StarterProgram } from '@/data/starterPrograms'
import { WORKOUT_LIBRARY } from '@/data/workoutLibrary'
import { applyStarterProgram } from '@/utils/starterProgram'
import { formatTarget } from '@/utils/exerciseTarget'
import type { DayOfWeek } from '@/types'

const WEEK: [DayOfWeek, string][] = [
  ['monday', 'M'],
  ['tuesday', 'T'],
  ['wednesday', 'W'],
  ['thursday', 'T'],
  ['friday', 'F'],
  ['saturday', 'S'],
  ['sunday', 'S'],
]

const DAY_NAMES: Record<DayOfWeek, string> = {
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  saturday: 'Sat',
  sunday: 'Sun',
}

/** Seven squares, filled on training days, so the shape of the week reads before the words. */
function WeekStrip({ program }: { program: StarterProgram }) {
  const days = Object.keys(program.schedule).length
  return (
    <div className="flex gap-1" role="img" aria-label={`${days} days a week`}>
      {WEEK.map(([day, letter]) => {
        const on = program.schedule[day] !== undefined
        return (
          <span
            key={day}
            className={`num w-6 h-6 rounded-sm flex items-center justify-center text-[10px] font-semibold ${
              on ? 'bg-ink text-canvas-950' : 'border border-surface-border text-ink-faint'
            }`}
          >
            {letter}
          </span>
        )
      })}
    </div>
  )
}

/** The days a routine runs on in a program, e.g. "Mon, Fri". */
function daysFor(program: StarterProgram, routineIndex: number): string {
  return WEEK.filter(([day]) => program.schedule[day] === routineIndex)
    .map(([day]) => DAY_NAMES[day])
    .join(', ')
}

/**
 * Picks a ready-made program: a list of the starter programs, then one program's routines
 * and exercises with a single "Use this program" button. Using one adds its routines and
 * a new weekly plan and switches to it; the user's own plans are kept, so it's safe to try.
 */
export function StarterProgramsSheet({ onClose }: { onClose: () => void }) {
  useBodyScrollLock()
  const [selected, setSelected] = useState<StarterProgram | null>(null)
  const [applying, setApplying] = useState(false)

  const handleUse = async () => {
    if (!selected) return
    setApplying(true)
    try {
      const program = await applyStarterProgram(selected)
      toast.success(`${program.name} is now your weekly plan`)
      onClose()
    } catch (err) {
      console.error('Failed to set up starter program:', err)
      toast.error('Couldn’t set up that program. Please try again.')
    } finally {
      setApplying(false)
    }
  }

  return createPortal(
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !applying) onClose()
      }}
    >
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="starter-programs-heading">
        <div className="p-6 pb-8">
          <div className="section-header mb-2">
            {selected ? (
              <button
                type="button"
                onClick={() => setSelected(null)}
                disabled={applying}
                className="btn-ghost -ml-4 !px-3"
              >
                <ChevronLeft size={18} strokeWidth={2} />
                All programs
              </button>
            ) : (
              <h2 id="starter-programs-heading" className="section-title text-2xl">
                Starter programs
              </h2>
            )}
            <button type="button" onClick={onClose} disabled={applying} className="btn-icon" aria-label="Close">
              <X size={18} strokeWidth={2} />
            </button>
          </div>

          {selected ? (
            <div>
              <h2 id="starter-programs-heading" className="display text-4xl text-ink leading-[0.9] mt-2">
                {selected.name}
              </h2>
              <p className="text-sm text-ink-muted mt-3">{selected.summary}</p>
              <div className="flex items-center justify-between gap-3 mt-4">
                <WeekStrip program={selected} />
                <span className="eyebrow text-right">{selected.equipment}</span>
              </div>

              <div className="mt-6 space-y-6">
                {selected.routines.map((routine, i) => (
                  <section key={routine.name} aria-label={routine.name}>
                    <div className="flex items-baseline justify-between gap-3 mb-1">
                      <h3 className="section-title">{routine.name}</h3>
                      <span className="eyebrow">{daysFor(selected, i)}</span>
                    </div>
                    <ol className="list-ruled">
                      {routine.exerciseIds.map((id) => {
                        const workout = WORKOUT_LIBRARY.find((w) => w.id === id)
                        if (!workout) return null
                        return (
                          <li key={id} className="flex items-baseline justify-between gap-3 py-2.5">
                            <span className="text-base text-ink">{workout.name}</span>
                            <span className="num text-sm text-ink-muted">{formatTarget(workout)}</span>
                          </li>
                        )
                      })}
                    </ol>
                  </section>
                ))}
              </div>

              <p className="text-xs text-ink-muted mt-6">
                Adds {selected.routines.length} {selected.routines.length === 1 ? 'routine' : 'routines'} and a new
                weekly plan, and switches to it. Your current plans and routines stay as they are.
              </p>
              <button
                type="button"
                onClick={handleUse}
                disabled={applying}
                className="btn-primary w-full min-h-14 text-base mt-4"
              >
                {applying ? 'Setting up…' : 'Use this program'}
              </button>
            </div>
          ) : (
            <>
              <p className="text-sm text-ink-muted mb-4">Pick one to see its routines. You can change anything after.</p>
              <ul className="list-ruled">
                {STARTER_PROGRAMS.map((program) => (
                  <li key={program.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(program)}
                      className="row-press w-full text-left py-4 flex items-center gap-3"
                    >
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="text-lg font-semibold text-ink">{program.name}</div>
                        <div className="text-sm text-ink-muted">{program.summary}</div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <WeekStrip program={program} />
                          <span className="eyebrow">{program.equipment}</span>
                        </div>
                      </div>
                      <ChevronRight size={18} strokeWidth={2} className="flex-none text-ink-faint" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
