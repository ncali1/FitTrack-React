import { useState } from 'react'
import { HeartPulse } from 'lucide-react'
import { useCardioStore } from '@/stores/cardio'
import { useSettingsStore } from '@/stores/settings'
import { addDays, getWeekStart, todayString } from '@/utils/calculations'
import { cardioTotals, formatDistance, formatTotalTime, sortCardioNewestFirst } from '@/utils/cardio'
import type { CardioSession } from '@/types'
import { CardioSessionRow } from './CardioDayCard'
import { CardioForm } from './CardioForm'

const RECENT_COUNT = 5

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Today", "Yesterday", or e.g. "Mon, Oct 19". */
function friendlyDate(dateStr: string, today: string): string {
  if (dateStr === today) return 'Today'
  if (dateStr === addDays(today, -1)) return 'Yesterday'
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y!, m! - 1, d!)
  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`
}

/**
 * Progress tab cardio overview: this week's session count, time, and distance as big open
 * figures with last week's beneath, plus the most recent sessions (tap to edit).
 */
export function CardioSummary() {
  const sessions = useCardioStore((s) => s.sessions)
  const distanceUnit = useSettingsStore((s) => s.distanceUnit)
  const [editing, setEditing] = useState<CardioSession | null>(null)

  const today = todayString()
  const weekStart = getWeekStart(today)
  const thisWeek = cardioTotals(sessions, weekStart, addDays(weekStart, 6))
  const lastWeek = cardioTotals(sessions, addDays(weekStart, -7), addDays(weekStart, -1))
  const recent = sortCardioNewestFirst(sessions).slice(0, RECENT_COUNT)

  if (sessions.length === 0) {
    return (
      <div className="border-t border-surface-border pt-6 pb-2 flex items-start gap-4">
        <HeartPulse size={40} strokeWidth={1.25} className="text-zone flex-none" aria-hidden="true" />
        <div>
          <p className="display text-xl text-ink">No cardio logged yet</p>
          <p className="text-ink-muted text-sm mt-1.5 max-w-[30ch]">Log a run, ride, or any other session from Train.</p>
        </div>
      </div>
    )
  }

  const stats = [
    { label: 'Sessions', value: String(thisWeek.sessions), previous: String(lastWeek.sessions) },
    { label: 'Time', value: formatTotalTime(thisWeek.durationSeconds), previous: formatTotalTime(lastWeek.durationSeconds) },
    {
      label: 'Distance',
      value: formatDistance(thisWeek.distanceKm, distanceUnit),
      previous: formatDistance(lastWeek.distanceKm, distanceUnit),
    },
  ]

  return (
    <div className="space-y-8">
      <div className="stat-row grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="stat !flex-col" data-testid={`cardio-stat-${stat.label.toLowerCase()}`}>
            <div className="stat-label">{stat.label}</div>
            <div className="stat-num !text-[1.75rem] sm:!text-4xl whitespace-nowrap">{stat.value}</div>
            <div className="num text-[11px] text-ink-faint whitespace-nowrap">Last week {stat.previous}</div>
          </div>
        ))}
      </div>

      <div>
        <h3 className="display text-lg text-ink mb-2">Recent</h3>
        <div className="list-ruled">
          {recent.map((session) => (
            <CardioSessionRow
              key={session.id}
              session={session}
              dateLabel={friendlyDate(session.date, today)}
              onClick={() => setEditing(session)}
            />
          ))}
        </div>
      </div>

      {editing && <CardioForm session={editing} defaultDate={editing.date} onClose={() => setEditing(null)} />}
    </div>
  )
}
