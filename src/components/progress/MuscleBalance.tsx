import { muscleGroupStyle } from '@/utils/muscleGroupStyles'
import type { MuscleGroupSets } from '@/utils/muscleBalance'

/**
 * Horizontal bar list of completed sets per muscle group over the active time range —
 * surfaces which muscle groups are getting trained and which are being neglected. Set as a
 * ruled list: group name in condensed caps, a thick square bar, the set count in mono.
 */
export function MuscleBalance({ data }: { data: MuscleGroupSets[] }) {
  if (data.length === 0) {
    return (
      <p className="border-t border-surface-border pt-4 text-ink-muted text-sm">No completed sets in this range yet.</p>
    )
  }

  const max = Math.max(...data.map((d) => d.sets))

  return (
    <ul className="list-ruled">
      {data.map(({ group, sets }) => (
        <li key={group} className="flex items-center gap-3 py-2.5">
          <span className={`display text-sm w-24 flex-none truncate ${muscleGroupStyle(group).text}`}>
            {group}
          </span>
          <div className="flex-1 h-3">
            <div
              className={`h-full ${muscleGroupStyle(group).bar}`}
              style={{ width: `${(sets / max) * 100}%` }}
            />
          </div>
          <span className="num text-sm text-ink w-16 flex-none text-right">
            {sets} set{sets === 1 ? '' : 's'}
          </span>
        </li>
      ))}
    </ul>
  )
}
