import { ChevronLeft, ChevronRight } from 'lucide-react'
import { todayString } from '@/utils/calculations'

/** Formats a YYYY-MM-DD date string as a short month + day label, e.g. "Jan 6". */
function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const d = new Date(year!, month! - 1, day!)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/**
 * Navigation bar for stepping between calendar weeks. Displays the week's date range as a
 * condensed headline, open on the ground; "This week" is marked in the zone hue because it
 * says where you are, not something to act on. The "next" button is disabled when the
 * current week is the present week.
 */
export function WeekNavigator({
  weekStart,
  weekEnd,
  onPrev,
  onNext,
}: {
  weekStart: string
  weekEnd: string
  onPrev: () => void
  onNext: () => void
}) {
  const today = todayString()
  const isCurrentWeek = today >= weekStart && today <= weekEnd

  return (
    <div className="flex items-center justify-between gap-2">
      <button onClick={onPrev} className="btn-icon -ml-2.5" aria-label="Previous week">
        <ChevronLeft size={20} strokeWidth={2.5} />
      </button>

      <div className="text-center">
        <p className="display text-2xl text-ink">
          {formatDate(weekStart)} – {formatDate(weekEnd)}
        </p>
        {isCurrentWeek && <p className="eyebrow text-zone mt-1.5">This week</p>}
      </div>

      <button
        onClick={onNext}
        disabled={isCurrentWeek}
        className="btn-icon -mr-2.5 disabled:opacity-30 disabled:cursor-not-allowed"
        aria-label="Next week"
      >
        <ChevronRight size={20} strokeWidth={2.5} />
      </button>
    </div>
  )
}
