const DAYS = [
  { key: 'monday', short: 'Mon' },
  { key: 'tuesday', short: 'Tue' },
  { key: 'wednesday', short: 'Wed' },
  { key: 'thursday', short: 'Thu' },
  { key: 'friday', short: 'Fri' },
  { key: 'saturday', short: 'Sat' },
  { key: 'sunday', short: 'Sun' },
]

type Breakdown = Record<string, { assigned: number; completed: number }>

/**
 * 7-bar view of the current week's completion, set open on the ground over a hairline
 * baseline. Bar height is the percent completed that day; rest days (nothing assigned)
 * render as a flat muted tick rather than an empty bar, and today is the solid zone-coloured bar
 * with its label in ink, so "how am I doing today" reads first.
 */
export function WeeklyBars({ breakdown, today }: { breakdown: Breakdown; today: string }) {
  return (
    <div className="flex flex-row items-stretch justify-between gap-2">
      {DAYS.map((day) => {
        const data = breakdown[day.key]
        const isRestDay = !data || data.assigned === 0
        const isToday = day.key === today
        const pct = data && data.assigned > 0 ? (data.completed / data.assigned) * 100 : 0
        const height = isRestDay ? '3px' : `${Math.max(6, Math.round(pct))}%`

        return (
          <div key={day.key} className="flex-1 flex flex-col items-center gap-2">
            <div className="w-full h-28 flex items-end justify-center border-b border-surface-border">
              <div
                className={`w-full max-w-7 transition-[height] duration-200 ease-out ${isRestDay ? 'bg-surface-border' : isToday ? 'bg-zone' : 'bg-zone/45'}`}
                style={{ height }}
                title={data ? `${data.completed} of ${data.assigned} completed` : 'Rest day'}
              />
            </div>
            <div className={`font-mono text-[11px] uppercase tracking-wider ${isToday ? 'text-ink font-semibold' : 'text-ink-muted'}`}>
              {day.short}
            </div>
          </div>
        )
      })}
    </div>
  )
}
