import { useMemo } from 'react'
import { useWorkoutSessionsStore } from '@/stores/workoutSessions'
import { useActiveProgram } from '@/hooks/useActiveProgram'
import { calculateStreak, todayString } from '@/utils/calculations'
import { countPersonalRecords } from '@/utils/personalRecords'

/**
 * Three lifetime totals under the profile header: workouts logged, current streak, records
 * set. A `<dl>` on the shared open stat row, so the figures read as a logbook tally rather
 * than three tiles.
 */
export function ProfileStats() {
  const sessions = useWorkoutSessionsStore((s) => s.sessions)
  const activeProgram = useActiveProgram()

  const workouts = sessions.filter((s) => s.exercises.some((e) => e.completed)).length
  const streak = calculateStreak(activeProgram, sessions, todayString())
  const records = useMemo(() => countPersonalRecords(sessions), [sessions])

  const stats = [
    { label: 'Workouts', value: workouts },
    { label: 'Day streak', value: streak },
    { label: 'Records set', value: records },
  ]

  return (
    <dl className="stat-row grid-cols-3">
      {stats.map((stat) => (
        <div key={stat.label} className="stat">
          <dt className="stat-label">{stat.label}</dt>
          <dd className="stat-num">{stat.value}</dd>
        </div>
      ))}
    </dl>
  )
}
