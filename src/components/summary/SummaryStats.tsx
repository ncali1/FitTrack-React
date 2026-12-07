/**
 * The week's totals as an open stat row: assigned, completed and the completion
 * percentage. Completed is set in chalk yellow (done), and the percentage joins it once the
 * week is mostly done (80%+). Below that it stays plain ink rather than turning amber or
 * red: red means an error in FitTrack, and a light week isn't one.
 */
export function SummaryStats({ totalAssigned, totalCompleted }: { totalAssigned: number; totalCompleted: number }) {
  const completionPercentage = totalAssigned === 0 ? 0 : Math.round((totalCompleted / totalAssigned) * 100)
  const completionColor = completionPercentage >= 80 ? 'text-mark-500' : 'text-ink'

  return (
    <dl className="stat-row grid-cols-3">
      <div className="stat">
        <dt className="stat-label">Assigned</dt>
        <dd className="stat-num">{totalAssigned}</dd>
      </div>
      <div className="stat">
        <dt className="stat-label">Completed</dt>
        <dd className="stat-num text-mark-500">{totalCompleted}</dd>
      </div>
      <div className="stat">
        <dt className="stat-label">Completion</dt>
        <dd className={`stat-num ${completionColor}`}>{completionPercentage}%</dd>
      </div>
    </dl>
  )
}
