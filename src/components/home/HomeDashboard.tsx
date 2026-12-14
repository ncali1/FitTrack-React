import { useState } from 'react'
import { formatTarget, isTimed } from '@/utils/exerciseTarget'
import { ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import { useRoutineStore, selectActiveRoutine } from '@/stores/routine'
import { isEmptyProgram } from '@/utils/starterProgram'
import { StarterProgramsSheet } from '@/components/routine/StarterProgramsSheet'
import { useActiveProgram } from '@/hooks/useActiveProgram'
import { useExercisesStore } from '@/stores/exercises'
import { useWorkoutSessionsStore } from '@/stores/workoutSessions'
import { useBodyWeightStore } from '@/stores/bodyWeight'
import { useSettingsStore } from '@/stores/settings'
import { useUIStore } from '@/stores/ui'
import {
  getDayOfWeek,
  getWeekStart,
  getPlannedExerciseIds,
  calculateWeeklySummary,
  calculateStreak,
  getIsoWeek,
  todayString,
} from '@/utils/calculations'
import { formatWeight } from '@/utils/units'
import { BackupReminder } from './BackupReminder'
import { WeekStrip } from './WeekStrip'

/**
 * Landing "Home" tab, laid out like the top of a logbook page. Today's plan is the hero: a
 * page-size headline, the numbered exercises with target sets×reps, and "Start workout" as
 * the screen's one solid action (or a rest-day note). Below it the week reads at a glance
 * as a big completion figure over a day-by-day strip, then an open stat row (streak,
 * latest body weight) and a backup reminder when one is due. Week completion moved out of
 * the stat row so it can show its shape, not just a percentage.
 * With no plan at all (a new user), the rest-day note would be misleading, so Home offers the
 * starter programs instead.
 * Reuses the same stores/calculations as Train/Progress rather than tracking its own
 * copy of any of this data.
 */
export function HomeDashboard() {
  const activeRoutine = useActiveProgram()
  const exercises = useExercisesStore((s) => s.exercises)
  const sessions = useWorkoutSessionsStore((s) => s.sessions)
  const assignExercise = useRoutineStore((s) => s.assignExercise)
  const logs = useBodyWeightStore((s) => s.logs)
  const weightUnit = useSettingsStore((s) => s.weightUnit)
  const setActiveTab = useUIStore((s) => s.setActiveTab)

  const [repeating, setRepeating] = useState(false)
  const [showStarters, setShowStarters] = useState(false)
  const savedProgram = selectActiveRoutine(useRoutineStore((s) => s.routines))
  const hasNoPlan = !savedProgram || isEmptyProgram(savedProgram)

  const todayStr = todayString()
  const todayExerciseIds = getPlannedExerciseIds(
    todayStr,
    activeRoutine,
    sessions.find((s) => s.date === todayStr)
  )
  const todayExercises = todayExerciseIds
    .map((id) => exercises.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => e !== undefined)
  const isRestDay = todayExercises.length === 0

  const lastWorkoutSession =
    [...sessions]
      .filter((s) => s.date < todayStr && s.exercises.some((e) => e.completed))
      .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null

  const handleRepeatLastWorkout = async () => {
    if (!lastWorkoutSession) return
    setRepeating(true)
    try {
      const exerciseIds = [
        ...new Set(lastWorkoutSession.exercises.filter((e) => e.completed).map((e) => e.exerciseId)),
      ].filter((id) => exercises.some((ex) => ex.id === id) && !todayExerciseIds.includes(id))

      for (const id of exerciseIds) {
        await assignExercise(getDayOfWeek(todayStr), id)
      }
      toast.success("Last workout's exercises added to today's plan")
    } catch (err) {
      console.error('Failed to repeat last workout:', err)
      toast.error('Failed to add exercises. Please try again.')
    } finally {
      setRepeating(false)
    }
  }

  const weekSummary = activeRoutine
    ? calculateWeeklySummary(getWeekStart(todayStr), activeRoutine, sessions)
    : null
  const weekCompletionPct = weekSummary?.completionPercentage ?? 0

  const streak = calculateStreak(activeRoutine, sessions, todayStr)

  const sortedLogs = [...logs].sort((a, b) => a.date.localeCompare(b.date))
  const latestLog = sortedLogs.at(-1) ?? null
  const previousLog = sortedLogs.at(-2) ?? null
  const bodyWeightDisplay = latestLog ? formatWeight(latestLog.weightKg, weightUnit) : '—'
  const deltaKg = latestLog && previousLog ? latestLog.weightKg - previousLog.weightKg : null
  const deltaDisplay =
    deltaKg === null ? weightUnit : `${deltaKg >= 0 ? '+' : ''}${formatWeight(deltaKg, weightUnit)} ${weightUnit}`

  const dateStamp = new Date()
    .toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: 'short' })
    .replace(/,/g, '')
  const weekNumber = getIsoWeek(todayStr)

  return (
    <div className="space-y-10">
      <header className="flex items-baseline justify-between eyebrow">
        <span>{dateStamp}</span>
        <span>Wk {weekNumber}</span>
      </header>

      {isRestDay && hasNoPlan ? (
        <section aria-labelledby="today-heading">
          <h1 id="today-heading" className="page-title !mb-0 max-w-[11ch]">
            No plan yet
          </h1>
          <p className="text-base text-ink-muted mt-5 max-w-[30ch]">
            Start from a ready-made program, or build your own week in Profile.
          </p>
          <button className="btn-primary w-full min-h-14 text-base mt-6" onClick={() => setShowStarters(true)}>
            Browse starter programs
          </button>
          {showStarters && <StarterProgramsSheet onClose={() => setShowStarters(false)} />}
        </section>
      ) : isRestDay ? (
        <section aria-labelledby="today-heading">
          <h1 id="today-heading" className="page-title !mb-0 max-w-[11ch]">
            Rest day
          </h1>
          <p className="text-base text-ink-muted mt-5 max-w-[30ch]">Nothing scheduled · recovery is part of the plan</p>
          {lastWorkoutSession && (
            <button className="btn-secondary w-full mt-6" disabled={repeating} onClick={handleRepeatLastWorkout}>
              {repeating ? 'Adding...' : 'Repeat last workout'}
            </button>
          )}
        </section>
      ) : (
        <section aria-labelledby="today-heading">
          <h1 id="today-heading" className="page-title !mb-0 max-w-[11ch]">
            Today's training
          </h1>
          <p className="eyebrow mt-5">
            {todayExercises.length} exercise{todayExercises.length === 1 ? '' : 's'}
            <span className="text-ink-faint"> · {todayExercises.some(isTimed) ? 'sets×reps or time' : 'sets×reps'}</span>
          </p>
          <ol className="list-ruled mt-3">
            {todayExercises.map((ex, i) => (
              <li key={ex.id} className="list-row">
                <span className="num text-xs text-ink-faint w-6 flex-none">{String(i + 1).padStart(2, '0')}</span>
                <span className="flex-1 min-w-0 truncate text-lg font-semibold leading-tight text-ink">{ex.name}</span>
                <span className="num text-lg font-medium text-ink">
                  {formatTarget(ex)}
                </span>
              </li>
            ))}
          </ol>
          <button
            className="btn-primary w-full mt-6 min-h-14 text-base !justify-between"
            onClick={() => setActiveTab('train')}
          >
            Start workout
            <ArrowRight size={20} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </section>
      )}

      <section aria-labelledby="week-heading" className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id="week-heading" className="section-title">
              This week
            </h2>
            {weekSummary && weekSummary.totalAssignedWorkouts > 0 && (
              <p className="eyebrow mt-2">
                {weekSummary.totalCompletedWorkouts} of {weekSummary.totalAssignedWorkouts} exercises
              </p>
            )}
          </div>
          <p className="flex items-baseline gap-1.5">
            <span className={`num text-5xl font-semibold leading-none ${weekCompletionPct === 100 ? 'text-mark-500' : 'text-ink'}`}>
              {weekCompletionPct}%
            </span>
            <span className="eyebrow">done</span>
          </p>
        </div>
        <WeekStrip breakdown={weekSummary?.dailyBreakdown ?? {}} today={getDayOfWeek(todayStr)} />
      </section>

      <dl className="stat-row grid-cols-2">
        <div className="stat">
          <dt className="stat-label">Streak</dt>
          <dd className="stat-num flex flex-wrap items-baseline gap-x-1.5">
            {streak}
            <span className="font-mono text-xs font-medium tracking-normal text-ink-faint">days</span>
          </dd>
        </div>
        <div className="stat">
          <dt className="stat-label">Body wt</dt>
          <dd className="stat-num flex flex-wrap items-baseline gap-x-1.5">
            {bodyWeightDisplay}
            <span className="font-mono text-xs font-medium tracking-normal text-ink-faint">{deltaDisplay}</span>
          </dd>
        </div>
      </dl>

      <BackupReminder />
    </div>
  )
}
