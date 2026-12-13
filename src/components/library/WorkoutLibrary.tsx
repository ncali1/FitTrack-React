import { useMemo, useState } from 'react'
import { formatTarget } from '@/utils/exerciseTarget'
import { createPortal } from 'react-dom'
import { Search, X, ChevronRight, Check, Plus, Pencil, Trash2, List, LayoutGrid } from 'lucide-react'
import { toast } from 'sonner'
import { useExercisesStore } from '@/stores/exercises'
import { useRoutineStore } from '@/stores/routine'
import { muscleGroupStyle } from '@/utils/muscleGroupStyles'
import { getDayOfWeek, getPlannedExerciseIds, todayString } from '@/utils/calculations'
import { useActiveProgram } from '@/hooks/useActiveProgram'
import { useWorkoutSessionsStore } from '@/stores/workoutSessions'
import { WORKOUT_LIBRARY, type LibraryWorkout } from '@/data/workoutLibrary'
import { useWorkoutTemplatesStore } from '@/stores/workoutTemplates'
import { ensureExerciseFromLibrary, findExerciseForLibraryWorkout } from '@/utils/libraryExercise'
import { ExercisePreview } from './ExercisePreview'
import { FigureThumbnail } from './FigureThumbnail'
import { CUSTOM_POSE_NOTE } from './customPose'
import { useSettingsStore } from '@/stores/settings'
import { InlineNameForm } from '@/components/profile/InlineNameForm'
import { ExerciseForm } from '@/components/exercises/ExerciseForm'
import type { Exercise, WorkoutTemplate } from '@/types'
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock'

/** Broader region groupings for the filter chips — several raw muscle groups collapse
 *  into one chip (e.g. Biceps/Triceps/Forearms -> Arms) to keep the filter row short. */
const FILTER_GROUPS = ['All', 'Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core']

function regionOf(muscleGroup: string): string {
  if (['Triceps', 'Biceps', 'Forearms'].includes(muscleGroup)) return 'Arms'
  if (['Quadriceps', 'Hamstrings', 'Glutes', 'Calves'].includes(muscleGroup)) return 'Legs'
  return muscleGroup
}

/** Order regions appear in the list, matching the filter chips. */
const REGION_ORDER = FILTER_GROUPS.slice(1)

/**
 * One row of the library: a built-in catalog entry (with the user's own copy attached
 * once they've used it), or an exercise the user created themselves.
 */
interface LibraryItem {
  key: string
  name: string
  targetSets: number
  targetReps: number
  targetSeconds?: number
  targetMuscleGroups: string[]
  description?: string
  /** The built-in entry this row comes from, if any. */
  catalog?: LibraryWorkout
  /** The user's own exercise for this row: their custom one, or their copy of the catalog entry. */
  exercise?: Exercise
}

/**
 * Splits an already region-sorted list into runs that share a body region, for the
 * section headings. Exercises whose first muscle isn't one of the chip regions go under "Other".
 */
function groupByRegion(items: LibraryItem[]): { region: string; items: LibraryItem[] }[] {
  const sections: { region: string; items: LibraryItem[] }[] = []
  for (const item of items) {
    const region = regionOf(item.targetMuscleGroups[0] ?? '')
    const label = REGION_ORDER.includes(region) ? region : 'Other'
    const last = sections[sections.length - 1]
    if (last?.region === label) last.items.push(item)
    else sections.push({ region: label, items: [item] })
  }
  return sections
}

/** Built-in entries plus the user's custom exercises, as one list ordered by body region. */
function buildLibrary(exercises: Exercise[]): LibraryItem[] {
  const catalogItems: LibraryItem[] = WORKOUT_LIBRARY.map((workout) => {
    const exercise = findExerciseForLibraryWorkout(workout, exercises)
    return {
      key: `catalog:${workout.id}`,
      name: workout.name,
      // Once the user has their own copy, show their targets rather than the defaults.
      targetSets: exercise?.targetSets ?? workout.targetSets,
      targetReps: exercise?.targetReps ?? workout.targetReps,
      targetSeconds: exercise ? exercise.targetSeconds : workout.targetSeconds,
      targetMuscleGroups: exercise?.targetMuscleGroups ?? workout.targetMuscleGroups,
      description: workout.description,
      catalog: workout,
      exercise,
    }
  })
  const customItems: LibraryItem[] = exercises
    .filter((exercise) => !WORKOUT_LIBRARY.some((w) => w.name.toLowerCase() === exercise.name.toLowerCase()))
    .map((exercise) => ({
      key: `custom:${exercise.id}`,
      name: exercise.name,
      targetSets: exercise.targetSets,
      targetReps: exercise.targetReps,
      targetSeconds: exercise.targetSeconds,
      targetMuscleGroups: exercise.targetMuscleGroups,
      exercise,
    }))

  const regionRank = (item: LibraryItem) => {
    const rank = REGION_ORDER.indexOf(regionOf(item.targetMuscleGroups[0] ?? ''))
    return rank === -1 ? REGION_ORDER.length : rank
  }
  // Array.prototype.sort is stable, so catalog order is kept within each region.
  return [...catalogItems, ...customItems].sort((a, b) => regionRank(a) - regionRank(b))
}

/**
 * The Library tab: one searchable, filterable list of every exercise — the built-in
 * catalog plus the user's own — shown as ruled rows or as tiles with a still of the 3D
 * character (the choice is a persisted per-device setting).
 * "Add exercise" creates a custom one. Tapping a row opens a sheet to add it to today or
 * to a routine (adding a catalog entry also adds it to the user's exercises the first
 * time), and to edit or delete it if it's custom.
 */
export function WorkoutLibrary() {
  const exercises = useExercisesStore((s) => s.exercises)
  const deleteExercise = useExercisesStore((s) => s.deleteExercise)
  const templates = useWorkoutTemplatesStore((s) => s.templates)
  const createTemplate = useWorkoutTemplatesStore((s) => s.createTemplate)
  const setTemplateExercises = useWorkoutTemplatesStore((s) => s.setTemplateExercises)
  const activeRoutine = useActiveProgram()
  const todaySession = useWorkoutSessionsStore((s) => s.sessions.find((session) => session.date === todayString()))
  const setPlannedExercises = useWorkoutSessionsStore((s) => s.setPlannedExercises)
  const assignExercise = useRoutineStore((s) => s.assignExercise)
  const view = useSettingsStore((s) => s.libraryView)
  const setView = useSettingsStore((s) => s.setLibraryView)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedGroup, setSelectedGroup] = useState('All')
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  /** `'new'` while creating an exercise, the exercise while editing it, else null. */
  const [editing, setEditing] = useState<Exercise | 'new' | null>(null)
  const [adding, setAdding] = useState(false)
  /** Whether the detail sheet is showing its routine list instead of its main actions. */
  const [pickingRoutine, setPickingRoutine] = useState(false)
  const [namingRoutine, setNamingRoutine] = useState(false)
  const library = useMemo(() => buildLibrary(exercises), [exercises])
  // Looked up by key so the sheet reflects edits and first-time copies as they happen.
  const selectedDetail = library.find((item) => item.key === selectedKey) ?? null
  useBodyScrollLock(selectedDetail !== null)

  const closeDetail = () => {
    setSelectedKey(null)
    setPickingRoutine(false)
    setNamingRoutine(false)
  }

  const today = getDayOfWeek(todayString())
  const todayAssignedIds = getPlannedExerciseIds(todayString(), activeRoutine, todaySession)

  const filteredWorkouts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return library.filter((workout) => {
      const matchesSearch = query === '' || workout.name.toLowerCase().includes(query)
      const matchesGroup =
        selectedGroup === 'All' || workout.targetMuscleGroups.some((m) => regionOf(m) === selectedGroup)
      return matchesSearch && matchesGroup
    })
  }, [library, searchQuery, selectedGroup])

  /** The user's exercise for a row, creating their copy of a catalog entry on first use. */
  const ensureExercise = async (item: LibraryItem): Promise<Exercise> =>
    item.exercise ?? (await ensureExerciseFromLibrary(item.catalog!))

  const handleDelete = async (exercise: Exercise) => {
    if (!confirm(`Delete "${exercise.name}"? It will also disappear from any day or routine it's on.`)) return
    try {
      await deleteExercise(exercise.id)
      closeDetail()
      toast.success(`Deleted ${exercise.name}`)
    } catch (err) {
      console.error('Failed to delete exercise:', err)
      toast.error('Failed to delete exercise')
    }
  }

  const handleAddToToday = async () => {
    if (!selectedDetail) return
    setAdding(true)
    try {
      const exerciseId = (await ensureExercise(selectedDetail)).id

      if (todayAssignedIds.includes(exerciseId)) {
        toast('Already in today’s plan')
      } else if (todaySession?.plannedExerciseIds) {
        // Today was swapped to a different routine, so the weekly program isn't what's showing.
        await setPlannedExercises(todayString(), [...todaySession.plannedExerciseIds, exerciseId])
        toast.success('Added to today’s workout')
      } else {
        await assignExercise(today, exerciseId)
        toast.success('Added to today’s workout')
      }
      closeDetail()
    } catch (err) {
      console.error('Failed to add to today:', err)
      toast.error('Failed to add to today')
    } finally {
      setAdding(false)
    }
  }

  /** Adds the open library entry to an existing routine, or to a new one named `newName`. */
  const handleAddToRoutine = async (target: WorkoutTemplate | { newName: string }) => {
    if (!selectedDetail) return
    setAdding(true)
    try {
      const exerciseId = (await ensureExercise(selectedDetail)).id
      if ('newName' in target) {
        await createTemplate(target.newName, [exerciseId])
        toast.success(`Created ${target.newName} with ${selectedDetail.name}`)
      } else {
        await setTemplateExercises(target.id, [...target.exerciseIds, exerciseId])
        toast.success(`Added to ${target.name}`)
      }
      closeDetail()
    } catch (err) {
      console.error('Failed to add to routine:', err)
      toast.error('Failed to add to routine')
    } finally {
      setAdding(false)
    }
  }

  const selectedExerciseId = selectedDetail?.exercise?.id
  const isCustom = selectedDetail !== null && !selectedDetail.catalog

  /** One row of the list view: the name large, its targets and muscles in mono beneath. */
  const renderRow = (workout: LibraryItem) => (
    <div
      key={workout.key}
      onClick={() => setSelectedKey(workout.key)}
      role="button"
      className="list-row row-press gap-4 px-3 py-4 cursor-pointer"
    >
      <div className="flex-1 min-w-0">
        <h3 className="text-xl font-extrabold leading-none truncate">{workout.name}</h3>
        <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted truncate">
          <span className="num text-[13px] font-semibold text-ink">
            {formatTarget(workout)}
          </span>{' '}
          · {workout.targetMuscleGroups.slice(0, 2).join(', ')}
        </div>
      </div>
      {!workout.catalog && <span className="badge-muted flex-none">Custom</span>}
      <ChevronRight size={18} strokeWidth={2} className="text-ink-faint flex-none" />
    </div>
  )

  /** One tile of the grid view: the figure standing open on the ground, name and targets under it. */
  const renderTile = (workout: LibraryItem) => (
    <div
      key={workout.key}
      onClick={() => setSelectedKey(workout.key)}
      role="button"
      className="relative flex flex-col pb-3 border-b border-surface-border row-press cursor-pointer"
    >
      {!workout.catalog && <span className="badge-muted absolute top-0 left-0 z-10">Custom</span>}
      <div aria-hidden="true">
        <FigureThumbnail
          targetMuscleGroups={workout.targetMuscleGroups}
          pattern={workout.catalog?.movementPattern}
          move={workout.catalog?.figureMove}
        />
      </div>
      <h3 className="text-base font-extrabold leading-[1.05] line-clamp-2 mt-2">{workout.name}</h3>
      <div className="mt-auto pt-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted truncate">
        <span className="num font-semibold text-ink">
          {formatTarget(workout)}
        </span>{' '}
        · {workout.targetMuscleGroups[0]}
      </div>
    </div>
  )

  // Under "All" the list is cut into body regions, like the sections of a printed index; with
  // a region chip on there is only one, so the heading would just repeat the chip.
  const sections = selectedGroup === 'All' ? groupByRegion(filteredWorkouts) : [{ region: null, items: filteredWorkouts }]

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="relative">
          <Search size={18} strokeWidth={2} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exercises"
            aria-label="Search workout library"
            className="field-input !pl-11 !pr-11 !py-3 text-base"
          />
          {searchQuery !== '' && (
            <button
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-0 top-0 h-full w-11 flex items-center justify-center text-ink-faint hover:text-ink"
            >
              <X size={18} strokeWidth={2} />
            </button>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {FILTER_GROUPS.map((group) => (
            <button
              key={group}
              onClick={() => setSelectedGroup(group)}
              aria-pressed={selectedGroup === group}
              className={
                selectedGroup === group
                  ? 'flex-none px-4 min-h-11 chip chip-on'
                  : 'flex-none px-4 min-h-11 chip hover:text-ink hover:border-ink-faint'
              }
            >
              {group}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <p className="flex items-baseline gap-2 min-w-0">
          <span className="num text-4xl font-semibold text-ink leading-none">{filteredWorkouts.length}</span>
          <span className="eyebrow">{filteredWorkouts.length === 1 ? 'exercise' : 'exercises'}</span>
        </p>
        <div className="flex items-center gap-1 flex-none">
          <button onClick={() => setEditing('new')} className="btn-ghost !px-3 text-ink">
            <Plus size={16} strokeWidth={2.5} className="text-accent" />
            Add exercise
          </button>
          <div className="flex border-l border-surface-border pl-1" role="group" aria-label="Layout">
            {([
              ['list', List, 'List view'],
              ['grid', LayoutGrid, 'Grid view'],
            ] as const).map(([value, Icon, label]) => (
              <button
                key={value}
                onClick={() => setView(value)}
                aria-pressed={view === value}
                aria-label={label}
                className={
                  view === value
                    ? 'w-11 h-11 flex items-center justify-center rounded-sm bg-surface-hover text-accent transition-colors'
                    : 'w-11 h-11 flex items-center justify-center rounded-sm text-ink-faint hover:text-ink transition-colors'
                }
              >
                <Icon size={18} strokeWidth={2} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredWorkouts.length === 0 ? (
        <div className="border-t border-surface-border text-center py-16">
          <div className="empty-blob"><Search size={22} strokeWidth={1.75} /></div>
          <p className="display text-3xl text-ink">No matches</p>
          <p className="text-ink-muted text-sm mt-2">Try a different search term or muscle group.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {sections.map(({ region, items }) => (
            <section key={region ?? 'all'}>
              {region && (
                <div className="flex items-baseline justify-between gap-3 mb-3">
                  <h2 className="section-title text-2xl">{region}</h2>
                  <span className="num text-xs text-ink-faint">{items.length}</span>
                </div>
              )}
              {view === 'grid' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-6 border-t border-surface-border pt-4">
                  {items.map(renderTile)}
                </div>
              ) : (
                <div className="list-ruled -mx-3">{items.map(renderRow)}</div>
              )}
            </section>
          ))}
        </div>
      )}

      {selectedDetail &&
        createPortal(
          <div
            className="modal-overlay"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeDetail()
            }}
          >
            <div className="modal-panel">
              <div className="px-6 pt-6">
                <h2 className="text-4xl font-black leading-[0.9]">{selectedDetail.name}</h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-3">
                  <p className="num text-sm font-semibold text-ink">
                    Target: {formatTarget(selectedDetail)}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedDetail.targetMuscleGroups.map((group) => (
                      <span key={group} className={`badge ${muscleGroupStyle(group).badge}`}>
                        {group}
                      </span>
                    ))}
                  </div>
                </div>
                {selectedDetail.description && (
                  <p className="text-sm text-ink-muted leading-relaxed mt-4">{selectedDetail.description}</p>
                )}
              </div>
              {/* The figure gets the sheet's full width between hairlines: it's the one picture here. */}
              <div className="mt-5 border-y border-surface-border">
                <ExercisePreview
                  targetMuscleGroups={selectedDetail.targetMuscleGroups}
                  pattern={selectedDetail.catalog?.movementPattern}
                  move={selectedDetail.catalog?.figureMove}
                />
              </div>
              <div className="px-6 pt-5 pb-6">
                {isCustom && <p className="text-xs text-ink-faint -mt-2 mb-5">{CUSTOM_POSE_NOTE}</p>}
                {pickingRoutine ? (
                  <div className="space-y-4">
                    <p className="section-title">Add to routine</p>
                    {templates.length > 0 && (
                      <ul className="list-ruled -mx-6">
                        {templates.map((template) => {
                          const included = selectedExerciseId !== undefined && template.exerciseIds.includes(selectedExerciseId)
                          const count = template.exerciseIds.length
                          return (
                            <li key={template.id}>
                              <button
                                onClick={() => handleAddToRoutine(template)}
                                disabled={adding || included}
                                aria-label={included ? `Already in ${template.name}` : `Add to ${template.name}`}
                                className="w-full list-row row-press justify-between px-6 text-left disabled:opacity-60 disabled:hover:bg-transparent"
                              >
                                <span className="min-w-0">
                                  <span className="block text-base font-semibold text-ink truncate">{template.name}</span>
                                  <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted mt-0.5">
                                    {count} {count === 1 ? 'exercise' : 'exercises'}
                                  </span>
                                </span>
                                {included ? (
                                  <span className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-ink-muted flex-none">
                                    <Check size={14} strokeWidth={2.5} />
                                    Added
                                  </span>
                                ) : (
                                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent flex-none">Add</span>
                                )}
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                    {namingRoutine ? (
                      <InlineNameForm
                        label="Routine name"
                        onSave={(name) => handleAddToRoutine({ newName: name })}
                        onCancel={() => setNamingRoutine(false)}
                      />
                    ) : (
                      <>
                        <button className="btn-secondary w-full" onClick={() => setNamingRoutine(true)}>
                          + New routine
                        </button>
                        <button className="btn-ghost w-full" onClick={() => setPickingRoutine(false)}>
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex gap-3">
                      <button className="btn-primary flex-1" disabled={adding} onClick={handleAddToToday}>
                        {adding ? 'Adding...' : 'Add to today'}
                      </button>
                      <button className="btn-secondary flex-1" disabled={adding} onClick={() => setPickingRoutine(true)}>
                        Add to routine
                      </button>
                    </div>
                    {isCustom && selectedDetail.exercise && (
                      <div className="flex gap-3">
                        <button
                          className="btn-secondary flex-1"
                          onClick={() => {
                            setEditing(selectedDetail.exercise!)
                            closeDetail()
                          }}
                        >
                          <Pencil size={14} strokeWidth={2} />
                          Edit
                        </button>
                        <button className="btn-danger flex-1" onClick={() => handleDelete(selectedDetail.exercise!)}>
                          <Trash2 size={14} strokeWidth={2} />
                          Delete
                        </button>
                      </div>
                    )}
                    <button className="btn-secondary w-full" onClick={closeDetail}>
                      Close
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {editing && (
        <ExerciseForm
          exercise={editing === 'new' ? null : editing}
          onSubmit={() => setEditing(null)}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  )
}
