import { useEffect, useMemo, useState } from 'react'
import { formatDuration, isTimed } from '@/utils/exerciseTarget'
import { useUIStore } from '@/stores/ui'
import { useExercisesStore } from '@/stores/exercises'
import { useWorkoutSessionsStore } from '@/stores/workoutSessions'
import { useActiveProgram } from '@/hooks/useActiveProgram'
import { useBodyWeightStore } from '@/stores/bodyWeight'
import { useSettingsStore } from '@/stores/settings'
import { calculatePersonalRecord } from '@/utils/personalRecords'
import { bestEstimatedOneRepMax } from '@/utils/oneRepMax'
import { calculateWeeklySummary, getWeekStart, getDayOfWeek, addDays, todayString } from '@/utils/calculations'
import { calculateMuscleGroupSets } from '@/utils/muscleBalance'
import { formatWeight } from '@/utils/units'
import { WeeklyBars } from './WeeklyBars'
import { MuscleBalance } from './MuscleBalance'
import { RepsChart } from './RepsChart'
import { WeightChart } from './WeightChart'
import { CompletionRateChart } from './CompletionRateChart'
import { ExerciseHistory } from './ExerciseHistory'
import { BodyWeightChart } from '@/components/bodyweight/BodyWeightChart'
import { BodyWeightLogForm } from '@/components/bodyweight/BodyWeightLogForm'
import { CardioSummary } from '@/components/cardio/CardioSummary'
import { TrendingUp } from 'lucide-react'

/** Formats a Date as a short month + day label for chart X-axis ticks, e.g. "Jan 6". */
function formatWeekLabel(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/**
 * Progress tab: this week's completion at a glance, a chip-picker of exercises with any
 * logged history driving a weight-over-time chart (plus reps/completion/full history
 * below for anyone who wants more detail than the design's single chart), and the body
 * weight trend — including the log-entry form, since this is the only place left to log
 * a new body weight reading now that there's no dedicated Weight tab.
 *
 * Sections sit open on the zone ground under condensed headings, separated by space rather
 * than boxes; the figures people come here for (PRs, cardio totals, latest body weight) are
 * big mono stats so they read before the charts beneath them.
 */
export function ProgressGraphs() {
  const selectedExercise = useUIStore((s) => s.selectedExercise)
  const setSelectedExercise = useUIStore((s) => s.setSelectedExercise)
  const timeRange = useUIStore((s) => s.timeRange)

  const exercises = useExercisesStore((s) => s.exercises)
  const activeRoutine = useActiveProgram()
  const weightUnit = useSettingsStore((s) => s.weightUnit)
  const sessions = useWorkoutSessionsStore((s) => s.sessions)
  const bodyWeightLogs = useBodyWeightStore((s) => s.logs)

  const [showLogWeight, setShowLogWeight] = useState(false)

  const today = todayString()

  const weekSummary = activeRoutine ? calculateWeeklySummary(getWeekStart(today), activeRoutine, sessions) : null

  const exercisesWithHistory = useMemo(
    () => exercises.filter((ex) => sessions.some((s) => s.exercises.some((e) => e.exerciseId === ex.id && e.completed))),
    [exercises, sessions]
  )

  // Defaults to the first exercise with logged history, so the chart isn't empty on
  // first visit — the design assumes something is always selected.
  useEffect(() => {
    if (exercisesWithHistory.length === 0) return
    if (selectedExercise && exercisesWithHistory.some((ex) => ex.id === selectedExercise)) return
    setSelectedExercise(exercisesWithHistory[0]!.id)
  }, [exercisesWithHistory, selectedExercise, setSelectedExercise])

  const selectedExerciseRecord = selectedExercise ? exercises.find((e) => e.id === selectedExercise) : undefined
  const exerciseName = selectedExerciseRecord?.name ?? ''
  const timed = selectedExerciseRecord ? isTimed(selectedExerciseRecord) : false

  // Called inside the selector (not selected-then-called-later) so this component
  // re-renders whenever `sessions` changes — see stores/routine.ts for why that
  // distinction matters with Zustand. This one is safe to call inline because
  // getCachedProgressData is memoized (a Map keyed by exercise+range) and returns the
  // *same* object reference on a cache hit — required by useSyncExternalStore, which
  // treats a new reference on every read as a changed value and re-renders forever.
  const progressData = useWorkoutSessionsStore((s) =>
    selectedExercise && activeRoutine
      ? s.getCachedProgressData(selectedExercise, exerciseName, timeRange.start, timeRange.end, activeRoutine)
      : null
  )

  // personalRecord is NOT selected this way: calculatePersonalRecord is a plain,
  // unmemoized function that builds a fresh object every call, so calling it inside a
  // Zustand selector would hit exactly the infinite-loop trap described above. Instead,
  // subscribe to the raw `sessions` array (itself a stable reference across unrelated
  // updates) and derive the record as an ordinary memoized render-body value.
  const personalRecord = useMemo(() => {
    if (!selectedExercise) return null
    const performances = sessions.flatMap((s) => s.exercises).filter((e) => e.exerciseId === selectedExercise)
    return calculatePersonalRecord(performances)
  }, [sessions, selectedExercise])

  const oneRepMax = useMemo(() => {
    if (!selectedExercise) return null
    const performances = sessions.flatMap((s) => s.exercises).filter((e) => e.exerciseId === selectedExercise)
    return bestEstimatedOneRepMax(performances)
  }, [sessions, selectedExercise])

  const muscleBalanceData = useMemo(
    () => calculateMuscleGroupSets(sessions, exercises, addDays(today, -28), today),
    [sessions, exercises, today]
  )

  const repsData = (progressData?.weeklyData ?? []).map((w) => ({
    weekLabel: formatWeekLabel(w.weekStartDate),
    averageReps: timed ? w.averageSeconds : w.averageReps,
  }))
  const weightData = (progressData?.weeklyData ?? []).map((w) => ({
    weekLabel: formatWeekLabel(w.weekStartDate),
    averageWeight: w.averageWeight === 0 ? null : w.averageWeight,
  }))
  const completionData = (progressData?.weeklyData ?? []).map((w) => ({
    weekLabel: formatWeekLabel(w.weekStartDate),
    completionRate: w.totalAssigned === 0 ? 0 : Math.round((w.completionCount / w.totalAssigned) * 100),
  }))

  const sessionDurations = sessions.map((s) => s.durationSeconds).filter((d): d is number => d != null)
  const avgSessionMinutes =
    sessionDurations.length > 0
      ? Math.round(sessionDurations.reduce((sum, d) => sum + d, 0) / sessionDurations.length / 60)
      : null

  return (
    <div className="space-y-14">
      <section>
        <div className="flex items-baseline justify-between gap-3 mb-5">
          <h2 className="section-title !text-2xl">This week</h2>
          {avgSessionMinutes !== null && (
            <span className="num text-xs text-ink-muted">Avg session: {avgSessionMinutes}m</span>
          )}
        </div>
        <WeeklyBars breakdown={weekSummary?.dailyBreakdown ?? {}} today={getDayOfWeek(today)} />
      </section>

      <section>
        <h2 className="section-title !text-2xl mb-5">Cardio</h2>
        <CardioSummary />
      </section>

      <section>
        <h2 className="section-title !text-2xl mb-5">
          Muscle balance <span className="eyebrow align-middle">(last 4 weeks)</span>
        </h2>
        <MuscleBalance data={muscleBalanceData} />
      </section>

      <section>
        <h2 className="section-title !text-2xl mb-5">Exercise progress</h2>

        {exercisesWithHistory.length === 0 ? (
          <div className="border-t border-surface-border pt-6 pb-2 flex items-start gap-4">
            <TrendingUp size={40} strokeWidth={1.25} className="text-zone flex-none" aria-hidden="true" />
            <div>
              <p className="display text-xl text-ink">No exercises logged yet</p>
              <p className="text-ink-muted text-sm mt-1.5 max-w-[30ch]">Complete a workout in Train to see progress here.</p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6 pb-1 -mx-1 px-1">
              {exercisesWithHistory.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => setSelectedExercise(ex.id)}
                  aria-pressed={selectedExercise === ex.id}
                  className={
                    selectedExercise === ex.id
                      ? 'flex-none min-h-11 px-3.5 chip chip-on'
                      : 'flex-none min-h-11 px-3.5 chip'
                  }
                >
                  {ex.name}
                </button>
              ))}
            </div>

            <div className="space-y-6">
              {personalRecord &&
                (personalRecord.maxWeight !== null ||
                  personalRecord.maxReps !== null ||
                  personalRecord.maxSeconds !== null) && (
                <div className={`stat-row ${timed ? 'grid-cols-2' : 'grid-cols-3'}`}>
                  <div className="stat !flex-col">
                    <p className="stat-label">Best Weight</p>
                    {personalRecord.maxWeight !== null ? (
                      <p className="stat-num !text-[1.75rem] sm:!text-4xl !text-mark">
                        {formatWeight(personalRecord.maxWeight, weightUnit)}
                        <span className="text-sm text-ink-muted font-semibold ml-0.5">{weightUnit}</span>
                      </p>
                    ) : (
                      <p className="text-sm text-ink-faint">No weight logged</p>
                    )}
                    {personalRecord.maxWeightReps && (
                      <p className="num text-xs text-ink-faint">× {personalRecord.maxWeightReps} reps</p>
                    )}
                  </div>
                  {timed ? (
                    <div className="stat !flex-col">
                      <p className="stat-label">Longest Hold</p>
                      {personalRecord.maxSeconds !== null ? (
                        <p className="stat-num !text-[1.75rem] sm:!text-4xl !text-mark">
                          {formatDuration(personalRecord.maxSeconds)}
                        </p>
                      ) : (
                        <p className="text-sm text-ink-faint">No holds logged</p>
                      )}
                    </div>
                  ) : (
                    <div className="stat !flex-col">
                      <p className="stat-label">Best Reps</p>
                      {personalRecord.maxReps !== null ? (
                        <p className="stat-num !text-[1.75rem] sm:!text-4xl !text-mark">{personalRecord.maxReps}</p>
                      ) : (
                        <p className="text-sm text-ink-faint">No reps logged</p>
                      )}
                      {personalRecord.maxRepsWeight != null && (
                        <p className="num text-xs text-ink-faint">
                          @ {formatWeight(personalRecord.maxRepsWeight, weightUnit)}{weightUnit}
                        </p>
                      )}
                    </div>
                  )}
                  {/* A one-rep max means nothing for a hold, so timed exercises show two stats. */}
                  {!timed && (
                    <div className="stat !flex-col">
                      <p className="stat-label">Est. 1RM</p>
                      {oneRepMax !== null ? (
                        <p className="stat-num !text-[1.75rem] sm:!text-4xl">
                          {formatWeight(oneRepMax.estimated, weightUnit)}
                          <span className="text-sm text-ink-muted font-semibold ml-0.5">{weightUnit}</span>
                        </p>
                      ) : (
                        <p className="text-sm text-ink-faint">No weight logged</p>
                      )}
                      {oneRepMax !== null && (
                        <p className="num text-xs text-ink-faint">
                          from {formatWeight(oneRepMax.weightKg, weightUnit)}
                          {weightUnit} × {oneRepMax.reps}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <WeightChart data={weightData} exerciseName={exerciseName} />
              <RepsChart data={repsData} exerciseName={exerciseName} timed={timed} />
              <CompletionRateChart data={completionData} />
              {selectedExercise && <ExerciseHistory exerciseId={selectedExercise} />}
            </div>
          </>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="section-title !text-2xl">Body weight</h2>
          <button
            className={showLogWeight ? 'btn-ghost !px-2' : 'btn-ghost !px-2 !text-accent-400'}
            onClick={() => setShowLogWeight((v) => !v)}
          >
            {showLogWeight ? 'Cancel' : '+ Log weight'}
          </button>
        </div>
        {showLogWeight && (
          <div className="mb-8">
            <BodyWeightLogForm />
          </div>
        )}
        <BodyWeightChart logs={bodyWeightLogs} />
      </section>
    </div>
  )
}
