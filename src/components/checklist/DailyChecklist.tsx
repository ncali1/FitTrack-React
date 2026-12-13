import { useEffect, useState } from 'react'
import { formatDuration } from '@/utils/exerciseTarget'
import { useRoutineStore } from '@/stores/routine'
import { useWorkoutTemplatesStore } from '@/stores/workoutTemplates'
import { useActiveProgram } from '@/hooks/useActiveProgram'
import { useExercisesStore } from '@/stores/exercises'
import { useWorkoutSessionsStore } from '@/stores/workoutSessions'
import { useSettingsStore } from '@/stores/settings'
import { useRestTimerStore } from '@/stores/restTimer'
import { useGuidedSessionStore } from '@/stores/guidedSession'
import { detectNewRecords } from '@/utils/personalRecords'
import { formatWeight } from '@/utils/units'
import { calculateSessionVolume, getExerciseHistory, getPlannedExerciseIds, todayString } from '@/utils/calculations'
import { suggestNextPerformance } from '@/utils/progressiveOverload'
import type { Exercise, ExercisePerformance } from '@/types'
import { DaySelector } from './DaySelector'
import { ChecklistItems } from './ChecklistItems'
import type { ChecklistItem } from './ChecklistItems'
import { PerformanceForm } from './PerformanceForm'
import { PRToast } from './PRToast'
import { GuidedSession } from './GuidedSession'
import { SessionGroupPicker } from './SessionGroupPicker'
import { RoutinePicker } from './RoutinePicker'
import { CardioDayCard } from '@/components/cardio/CardioDayCard'
import { Check, Moon } from 'lucide-react'

interface SessionSummary {
  count: number
  volumeKg: number
}

/**
 * Shows the list of exercises planned for a selected date as a checklist — whatever the
 * weekly program schedules for that weekday, unless the date was switched to a different
 * routine (see RoutinePicker), in which case that routine's exercises. Toggling an
 * incomplete exercise opens the PerformanceForm so the user can log actual sets, reps,
 * weight, and difficulty. Toggling a completed exercise marks it incomplete. Changes are
 * persisted to the workout sessions store.
 */
export function DailyChecklist() {
  // Select the raw reactive arrays (not the store's getter *methods*, which are stable
  // function references React/Zustand won't re-render on) and derive everything else
  // from them below, so the checklist re-renders whenever routines/exercises/sessions
  // actually change — including changes that don't happen to touch local component state.
  const activeProgram = useActiveProgram()
  const templates = useWorkoutTemplatesStore((s) => s.templates)
  const loadRoutines = useRoutineStore((s) => s.loadRoutines)
  const loadTemplates = useWorkoutTemplatesStore((s) => s.loadTemplates)
  const exercises = useExercisesStore((s) => s.exercises)
  const loadExercises = useExercisesStore((s) => s.loadExercises)
  const sessions = useWorkoutSessionsStore((s) => s.sessions)
  const createSession = useWorkoutSessionsStore((s) => s.createSession)
  const logPerformance = useWorkoutSessionsStore((s) => s.logPerformance)
  const loadSessions = useWorkoutSessionsStore((s) => s.loadSessions)
  const setPlannedExercises = useWorkoutSessionsStore((s) => s.setPlannedExercises)
  const weightUnit = useSettingsStore((s) => s.weightUnit)
  const restDuration = useSettingsStore((s) => s.restDuration)
  const startRestTimer = useRestTimerStore((s) => s.start)

  const guided = useGuidedSessionStore((s) => s.session)
  const startGuided = useGuidedSessionStore((s) => s.start)
  const swapGuided = useGuidedSessionStore((s) => s.swap)
  const endGuided = useGuidedSessionStore((s) => s.end)

  // A guided workout already under way (this tab was left and come back to, or the app
  // was reopened) picks up on the date it was started for.
  const [selectedDate, setSelectedDate] = useState(() => useGuidedSessionStore.getState().session?.date ?? todayString())
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [prMessage, setPrMessage] = useState<string | null>(null)
  // Distinguishes consecutive PR toasts that happen to share the same message text, so
  // PRToast always remounts (and replays its enter animation + dismiss timer) for a new PR.
  const [prToastId, setPrToastId] = useState(0)
  const [groupPickerExercises, setGroupPickerExercises] = useState<Exercise[] | null>(null)
  const [sessionSummary, setSessionSummary] = useState<SessionSummary | null>(null)
  const [showRoutinePicker, setShowRoutinePicker] = useState(false)

  useEffect(() => {
    Promise.all([loadRoutines(), loadTemplates(), loadExercises(), loadSessions()]).catch((err) => {
      console.error('Failed to load data:', err)
      setError('Failed to load workout data. Please refresh the page.')
    })
  }, [loadRoutines, loadTemplates, loadExercises, loadSessions])

  const currentSession = sessions.find((s) => s.date === selectedDate)
  const isOverridden = currentSession?.plannedExerciseIds !== undefined
  const exerciseIdsForDay = getPlannedExerciseIds(selectedDate, activeProgram, currentSession)
  const exercisesForDay = exerciseIdsForDay
    .map((id) => exercises.find((e) => e.id === id))
    .filter((ex): ex is Exercise => ex !== undefined)

  const resolvedGuidedGroups = guided?.groups.map((ids) => ids.map((id) => exercises.find((e) => e.id === id)))
  /** The running guided session's exercises, or `null` if there is none or one of them no longer exists. */
  const guidedGroups =
    resolvedGuidedGroups && resolvedGuidedGroups.every((group) => group.every((ex) => ex !== undefined))
      ? (resolvedGuidedGroups as Exercise[][])
      : null
  // An exercise in the session was deleted (e.g. on another device) — it can't be resumed.
  const guidedIsBroken = guided !== null && guidedGroups === null
  useEffect(() => {
    if (guidedIsBroken) endGuided()
  }, [guidedIsBroken, endGuided])

  const completedExerciseIds = (currentSession?.exercises ?? []).filter((e) => e.completed).map((e) => e.exerciseId)

  /** All logged performance entries for the given exercise across all sessions. */
  const performanceByExercise = (exerciseId: string) =>
    sessions.flatMap((s) => s.exercises).filter((e) => e.exerciseId === exerciseId)

  const existingPerformance: ExercisePerformance | null =
    activeExercise && currentSession
      ? (currentSession.exercises.find((e) => e.exerciseId === activeExercise.id) ?? null)
      : null

  const activeExerciseSuggestion = activeExercise
    ? suggestNextPerformance(getExerciseHistory(activeExercise.id, sessions))
    : null

  const checklistItems: ChecklistItem[] = exercisesForDay.map((exercise) => {
    const performance = currentSession?.exercises.find((p) => p.exerciseId === exercise.id)

    let isWeightPR = false
    let isRepsPR = false
    let isTimePR = false
    if (performance?.completed) {
      const allPerformances = performanceByExercise(exercise.id)
      const priorPerformances = allPerformances.filter((p) => p.timestamp !== performance.timestamp)
      const flags = detectNewRecords(priorPerformances, performance)
      isWeightPR = flags.isWeightPR
      isRepsPR = flags.isRepsPR
      isTimePR = flags.isTimePR
    }

    return {
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      targetSets: exercise.targetSets,
      targetReps: exercise.targetReps,
      targetSeconds: exercise.targetSeconds,
      targetMuscleGroups: exercise.targetMuscleGroups,
      notes: exercise.notes,
      completed: performance?.completed ?? false,
      performance,
      isWeightPR,
      isRepsPR,
      isTimePR,
    }
  })

  /** Returns the ID of the existing session for the selected date, creating a new one if needed. */
  async function ensureSession(): Promise<string> {
    if (currentSession) return currentSession.id
    const created = await createSession(selectedDate)
    return created.id
  }

  const handleToggle = async (exerciseId: string) => {
    const exercise = exercises.find((e) => e.id === exerciseId)
    if (!exercise) return

    const isCompleted = completedExerciseIds.includes(exerciseId)

    try {
      if (isCompleted) {
        const sessionId = await ensureSession()
        await logPerformance(sessionId, exerciseId, { completed: false })
        if (activeExercise?.id === exerciseId) setActiveExercise(null)
      } else {
        setActiveExercise(exercise)
      }
    } catch (err) {
      console.error('Failed to toggle exercise:', err)
      setError('Failed to save workout. Please try again.')
    }
  }

  /** Shared by the ad-hoc (tap-a-checklist-item) and guided-session logging paths. */
  const logExercisePerformance = async (
    exercise: Exercise,
    performance: Omit<ExercisePerformance, 'exerciseId' | 'timestamp'>
  ) => {
    // Compute PR status against state *before* this submission is applied.
    const priorPerformances = performanceByExercise(exercise.id)
    const { isWeightPR, isRepsPR, isTimePR } = detectNewRecords(priorPerformances, performance)

    const sessionId = await ensureSession()
    await logPerformance(sessionId, exercise.id, performance)

    const countPR = isRepsPR || isTimePR
    if (isWeightPR || countPR) {
      if (isWeightPR && countPR) {
        setPrMessage(`${exercise.name}: new best weight and ${isTimePR ? 'hold' : 'reps'}!`)
      } else if (isWeightPR) {
        setPrMessage(`${exercise.name}: new heaviest weight — ${formatWeight(performance.weight, weightUnit)}${weightUnit}!`)
      } else if (isTimePR) {
        setPrMessage(`${exercise.name}: new longest hold — ${formatDuration(performance.actualSeconds!)}!`)
      } else {
        setPrMessage(`${exercise.name}: new best reps — ${performance.actualReps}!`)
      }
      setPrToastId((id) => id + 1)
    }
  }

  const handlePerformanceSubmit = async (performance: Omit<ExercisePerformance, 'exerciseId' | 'timestamp'>) => {
    if (!activeExercise) return

    try {
      await logExercisePerformance(activeExercise, performance)
      setActiveExercise(null)
      if (performance.completed) {
        startRestTimer(activeExercise.restSeconds ?? restDuration)
      }
    } catch (err) {
      console.error('Failed to submit performance:', err)
      setError('Failed to save workout. Please try again.')
    }
  }

  const handleStartGuidedWorkout = () => {
    const pending = exercisesForDay.filter((ex) => !completedExerciseIds.includes(ex.id))
    if (pending.length === 0) return
    setGroupPickerExercises(pending)
  }

  const handleConfirmGroups = (groups: Exercise[][]) => {
    startGuided(
      selectedDate,
      groups.map((group) => group.map((ex) => ex.id))
    )
    setGroupPickerExercises(null)
  }

  const handleGuidedLog = async (
    exercise: Exercise,
    performance: Omit<ExercisePerformance, 'exerciseId' | 'timestamp'>
  ) => {
    try {
      await logExercisePerformance(exercise, performance)
    } catch (err) {
      console.error('Failed to submit performance:', err)
      setError('Failed to save workout. Please try again.')
    }
  }

  /** Puts the swapped-in exercise in the running session, and in the day's plan so the
   *  checklist and completion stats match what was actually done. */
  const handleGuidedSwap = async (from: Exercise, to: Exercise) => {
    swapGuided(from.id, to.id)
    const swapped = exerciseIdsForDay.map((id) => (id === from.id ? to.id : id))
    try {
      await setPlannedExercises(selectedDate, [...new Set(swapped)])
    } catch (err) {
      console.error('Failed to swap exercise:', err)
      setError('Failed to save the swap. Please try again.')
    }
  }

  const handleGuidedComplete = () => {
    // Reads the store directly (not the reactive `sessions` above) because this runs at
    // the tail of an async chain that began at an earlier render — the closure captured
    // then would be stale and miss the just-logged final exercise.
    const loggedIds = new Set((guidedGroups ?? []).flat().map((ex) => ex.id))
    const session = useWorkoutSessionsStore.getState().sessions.find((s) => s.date === selectedDate)
    const loggedPerformances = (session?.exercises ?? []).filter((p) => loggedIds.has(p.exerciseId))

    if (session && guided) {
      const durationSeconds = Math.round((Date.now() - guided.startedAt) / 1000)
      useWorkoutSessionsStore
        .getState()
        .updateSession(session.id, { durationSeconds })
        .catch((err) => console.error('Failed to save session duration:', err))
    }
    setSessionSummary({
      count: loggedPerformances.filter((p) => p.completed).length,
      volumeKg: calculateSessionVolume(loggedPerformances),
    })
    endGuided()
  }

  /** Swaps the selected date's plan for a routine's exercises, or adds them to what's there. */
  const handlePickRoutine = async (templateId: string, mode: 'replace' | 'add') => {
    const template = templates.find((t) => t.id === templateId)
    if (!template) return
    try {
      const exerciseIds =
        mode === 'add' ? [...new Set([...exerciseIdsForDay, ...template.exerciseIds])] : template.exerciseIds
      await setPlannedExercises(selectedDate, exerciseIds)
      setShowRoutinePicker(false)
    } catch (err) {
      console.error('Failed to switch routine:', err)
      setError('Failed to switch routine. Please try again.')
    }
  }

  const handleRestoreSchedule = async () => {
    try {
      await setPlannedExercises(selectedDate, undefined)
    } catch (err) {
      console.error('Failed to restore the scheduled plan:', err)
      setError('Failed to restore the scheduled plan. Please try again.')
    }
  }

  const handleDateChange = (date: string) => {
    setSelectedDate(date)
    setActiveExercise(null)
  }

  if (sessionSummary) {
    return (
      <div className="flex flex-col pt-6 pb-10">
        <Check size={56} strokeWidth={3} className="text-mark-500 -ml-1" aria-hidden="true" />
        <h1 className="display text-6xl leading-[0.86] text-ink mt-4">Workout complete</h1>
        <p className="text-ink-muted mt-3">Nice work — that's today's session done.</p>
        <dl className="stat-row grid-cols-2 mt-8 border-t-2 border-t-mark-500">
          <div className="stat">
            <dt className="stat-label">Exercises</dt>
            <dd className="stat-num text-6xl">{sessionSummary.count}</dd>
          </div>
          <div className="stat">
            <dt className="stat-label">Volume</dt>
            <dd className="stat-num text-6xl">
              {formatWeight(sessionSummary.volumeKg, weightUnit)}
              <span className="text-xl text-ink-faint">{weightUnit}</span>
            </dd>
          </div>
        </dl>
        <button className="btn-primary w-full min-h-14 text-base mt-10" onClick={() => setSessionSummary(null)}>
          Done
        </button>
      </div>
    )
  }

  const hasPendingWork = exercisesForDay.some((ex) => !completedExerciseIds.includes(ex.id))
  const doneCount = exercisesForDay.filter((ex) => completedExerciseIds.includes(ex.id)).length

  return (
    <div className="space-y-7">
      {error && (
        <div className="alert-error">
          <p className="text-red-400 text-sm">{error}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-red-400 hover:text-red-300 ml-2 text-lg leading-none"
            aria-label="Dismiss error"
          >
            &times;
          </button>
        </div>
      )}

      {prMessage && <PRToast key={prToastId} message={prMessage} onDismissed={() => setPrMessage(null)} />}

      {groupPickerExercises ? (
        <SessionGroupPicker
          exercises={groupPickerExercises}
          onStart={handleConfirmGroups}
          onCancel={() => setGroupPickerExercises(null)}
        />
      ) : guidedGroups ? (
        <GuidedSession
          groups={guidedGroups}
          sessions={sessions}
          restDuration={restDuration}
          onLogExercise={handleGuidedLog}
          onSwapExercise={handleGuidedSwap}
          onComplete={handleGuidedComplete}
          onExit={endGuided}
        />
      ) : (
        <>
          <DaySelector selectedDate={selectedDate} onSelectedDateChange={handleDateChange} />

          {exercisesForDay.length === 0 ? (
            <div className="border-t border-surface-border pt-8 pb-4">
              <Moon size={28} strokeWidth={1.75} className="text-ink-faint mb-4" aria-hidden="true" />
              <p className="display text-5xl text-ink">Rest day</p>
              <p className="text-ink-muted text-sm mt-2">No exercises scheduled for this day.</p>
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-end justify-between gap-3 mb-3">
                  <h2 className="section-title text-2xl">Exercises</h2>
                  <span className={`num text-lg font-semibold ${hasPendingWork ? 'text-ink-muted' : 'text-mark-500'}`}>
                    {doneCount}/{exercisesForDay.length}
                    <span className="text-xs ml-1.5 font-medium uppercase tracking-[0.12em]">done</span>
                  </span>
                </div>
                <ChecklistItems items={checklistItems} onToggle={handleToggle} />
              </div>
              {hasPendingWork && (
                <button className="btn-primary w-full min-h-14 text-base" onClick={handleStartGuidedWorkout}>
                  Start guided workout
                </button>
              )}
            </>
          )}

          <div className="flex flex-wrap justify-center gap-x-2">
            <button className="btn-ghost text-xs" onClick={() => setShowRoutinePicker(true)}>
              {exercisesForDay.length === 0 ? 'Do a routine' : 'Do a different routine'}
            </button>
            {isOverridden && (
              <button className="btn-ghost text-xs" onClick={handleRestoreSchedule}>
                Back to the scheduled plan
              </button>
            )}
          </div>

          <CardioDayCard date={selectedDate} />

          {showRoutinePicker && (
            <RoutinePicker
              templates={templates}
              canAdd={exercisesForDay.length > 0}
              onPick={handlePickRoutine}
              onCancel={() => setShowRoutinePicker(false)}
            />
          )}

          {activeExercise && (
            <PerformanceForm
              key={`${activeExercise.id}-${existingPerformance?.timestamp ?? 'new'}`}
              exerciseId={activeExercise.id}
              exerciseName={activeExercise.name}
              targetSets={activeExercise.targetSets}
              targetReps={activeExercise.targetReps}
              targetSeconds={activeExercise.targetSeconds}
              notes={activeExercise.notes}
              existingPerformance={existingPerformance}
              suggestion={activeExerciseSuggestion}
              onSubmit={handlePerformanceSubmit}
              onCancel={() => setActiveExercise(null)}
            />
          )}
        </>
      )}
    </div>
  )
}
