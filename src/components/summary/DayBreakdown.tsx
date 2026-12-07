const DAYS = [
  { key: 'monday', label: 'Mon' },
  { key: 'tuesday', label: 'Tue' },
  { key: 'wednesday', label: 'Wed' },
  { key: 'thursday', label: 'Thu' },
  { key: 'friday', label: 'Fri' },
  { key: 'saturday', label: 'Sat' },
  { key: 'sunday', label: 'Sun' },
]

type Breakdown = Record<string, { assigned: number; completed: number }>

/** Status icon: ✓ fully complete, · partially complete, × none complete, — no workouts. */
function statusIcon(breakdown: Breakdown, day: string): string {
  const data = breakdown[day]
  if (!data || data.assigned === 0) return '—'
  if (data.completed === data.assigned) return '✓'
  if (data.completed > 0) return '·'
  return '×'
}

/**
 * Only "done" carries colour (chalk yellow, solid when complete, outlined when partial);
 * a planned day not done stays neutral, since red is kept for errors.
 */
function statusClass(breakdown: Breakdown, day: string): string {
  const data = breakdown[day]
  if (!data || data.assigned === 0) return 'text-ink-faint'
  if (data.completed === data.assigned) return 'bg-mark-500 text-canvas-950 font-bold'
  if (data.completed > 0) return 'border border-mark-500 text-mark-500 font-bold'
  return 'border border-surface-border text-ink-muted font-bold'
}

function statusTitle(breakdown: Breakdown, day: string): string {
  const data = breakdown[day]
  if (!data || data.assigned === 0) return 'No workouts assigned'
  return `${data.completed} of ${data.assigned} completed`
}

/**
 * A 7-column ruled strip (Mon–Sun), open on the ground: each day shows its status mark and
 * a "completed/assigned" count in mono.
 */
export function DayBreakdown({ breakdown }: { breakdown: Breakdown }) {
  return (
    <div className="grid grid-cols-7 border-y border-surface-border divide-x divide-surface-border">
      {DAYS.map((day) => (
        <div key={day.key} className="flex flex-col items-center py-4 px-1">
          <span className="eyebrow !text-[10px] text-ink-faint mb-2.5">{day.label}</span>
          <div className="flex flex-col items-center gap-2">
            <span
              className={`w-8 h-8 rounded-sm flex items-center justify-center text-sm ${statusClass(breakdown, day.key)}`}
              title={statusTitle(breakdown, day.key)}
            >
              {statusIcon(breakdown, day.key)}
            </span>
            <span className="num text-xs text-ink-muted">
              {breakdown[day.key]?.completed ?? 0}/{breakdown[day.key]?.assigned ?? 0}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
