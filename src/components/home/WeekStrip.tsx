import type { WeeklySummary } from '@/types'

const DAYS = [
  { key: 'monday', short: 'M', label: 'Mon' },
  { key: 'tuesday', short: 'T', label: 'Tue' },
  { key: 'wednesday', short: 'W', label: 'Wed' },
  { key: 'thursday', short: 'T', label: 'Thu' },
  { key: 'friday', short: 'F', label: 'Fri' },
  { key: 'saturday', short: 'S', label: 'Sat' },
  { key: 'sunday', short: 'S', label: 'Sun' },
]

type Breakdown = WeeklySummary['dailyBreakdown']

/** How a day reads in words, for the strip's accessible label. */
function describeDay(label: string, day: Breakdown[string] | undefined): string {
  if (!day || day.assigned === 0) return `${label} rest`
  return `${label} ${day.completed} of ${day.assigned} done`
}

/**
 * The week at a glance: one column per day, filled from the bottom in chalk yellow by how
 * much of that day's plan is done, an empty ruled box for a planned day not started, and a
 * bare hairline for a rest day. Today's letter is set in ink with a bar in the zone hue.
 *
 * Drawn rather than listed so the shape of the week reads before any number does; the
 * whole strip is one labelled image to screen readers, since seven separate cells would
 * only be noise.
 */
export function WeekStrip({ breakdown, today }: { breakdown: Breakdown; today: string }) {
  const label = DAYS.map((d) => describeDay(d.label, breakdown[d.key])).join(', ')

  return (
    <div role="img" aria-label={label} className="grid grid-cols-7 gap-1.5">
      {DAYS.map((d) => {
        const day = breakdown[d.key]
        const assigned = day?.assigned ?? 0
        const completed = Math.min(day?.completed ?? 0, assigned)
        const isToday = d.key === today
        const fill = assigned === 0 ? 0 : Math.round((completed / assigned) * 100)

        return (
          <div key={d.key} className="flex flex-col items-stretch gap-2" aria-hidden="true">
            <div className="relative h-14 flex items-end">
              {assigned === 0 ? (
                <div className="w-full border-b border-surface-border" />
              ) : (
                <div
                  className={`relative w-full h-full border overflow-hidden ${
                    fill === 100 ? 'border-mark-500' : isToday ? 'border-ink-faint' : 'border-surface-border'
                  }`}
                >
                  <div
                    className="absolute inset-x-0 bottom-0 bg-mark-500 transition-[height] duration-200 ease-out"
                    style={{ height: `${fill}%` }}
                  />
                </div>
              )}
            </div>
            <div className="flex flex-col items-center gap-1">
              <span
                className={`font-mono text-[11px] font-semibold uppercase ${isToday ? 'text-ink' : 'text-ink-faint'}`}
              >
                {d.short}
              </span>
              <span className={`h-0.5 w-3 ${isToday ? 'bg-zone' : 'bg-transparent'}`} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
