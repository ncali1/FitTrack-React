import { useEffect, useState, lazy, Suspense } from 'react'
import { Scale, Trash2 } from 'lucide-react'
import { useBodyWeightStore } from '@/stores/bodyWeight'
import { useSettingsStore } from '@/stores/settings'
import { formatWeight } from '@/utils/units'
import { BodyWeightLogForm } from './BodyWeightLogForm'

// Lazy-loaded — pulls in Chart.js, only needed once this tab is visited.
const BodyWeightChart = lazy(() =>
  import('./BodyWeightChart').then((m) => ({ default: m.BodyWeightChart }))
)

/** Formats a YYYY-MM-DD string as a short readable date, e.g. "Jan 6, 2026". */
function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const d = new Date(year!, month! - 1, day!)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/**
 * Composition-root page for the Body Weight tab. Composes a log-entry form, a
 * chronological chart, and a deletable log list — separate from workout performance
 * data. Laid open on the ground: big heading, form, headline figure + chart, then a ruled
 * log with the weights in mono so the column of numbers lines up.
 */
export function BodyWeightTracker() {
  const logs = useBodyWeightStore((s) => s.logs)
  const loading = useBodyWeightStore((s) => s.loading)
  const loadLogs = useBodyWeightStore((s) => s.loadLogs)
  const deleteLog = useBodyWeightStore((s) => s.deleteLog)
  const weightUnit = useSettingsStore((s) => s.weightUnit)

  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadLogs().catch((err) => {
      console.error('Failed to load body weight logs:', err)
      setError('Failed to load body weight logs. Please refresh the page.')
    })
  }, [loadLogs])

  /** Logged entries, newest first, for the log list (chart shows them oldest-first). */
  const recentLogs = [...logs].sort((a, b) => b.date.localeCompare(a.date))

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this entry?')) return
    try {
      await deleteLog(id)
    } catch (err) {
      console.error('Failed to delete body weight log:', err)
      setError('Failed to delete entry. Please try again.')
    }
  }

  return (
    <div className="space-y-10">
      <header>
        <h2 className="section-title !text-4xl">Body Weight</h2>
        <p className="eyebrow mt-2">{logs.length} entries logged</p>
      </header>

      {error && (
        <div className="alert-error">
          <p className="text-red-400 text-sm">{error}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            className="btn-icon !text-red-400 hover:!text-red-300 text-lg leading-none"
            aria-label="Dismiss error"
          >
            &times;
          </button>
        </div>
      )}

      <BodyWeightLogForm />

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-surface-border border-t-accent-500 rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <Suspense fallback={<p className="py-14 text-center eyebrow">Loading chart…</p>}>
            <BodyWeightChart logs={logs} />
          </Suspense>

          <section>
            <h3 className="section-title mb-4">Log</h3>

            {recentLogs.length === 0 ? (
              <div className="border-t border-surface-border pt-8 pb-4 flex items-start gap-4">
                <Scale size={40} strokeWidth={1.25} className="text-zone flex-none" aria-hidden="true" />
                <p className="text-ink text-base leading-snug max-w-[24ch]">No entries yet — log your weight above.</p>
              </div>
            ) : (
              <ul className="list-ruled">
                {recentLogs.map((log) => (
                  <li key={log.id} className="list-row justify-between">
                    <p className="eyebrow">{formatDate(log.date)}</p>
                    <div className="flex items-center gap-2">
                      <span className="num text-xl font-semibold text-ink">
                        {formatWeight(log.weightKg, weightUnit)}{weightUnit}
                      </span>
                      <button onClick={() => handleDelete(log.id)} className="btn-icon" aria-label="Delete entry">
                        <Trash2 size={16} strokeWidth={2} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
