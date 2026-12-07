import { Line } from 'react-chartjs-2'
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js'
import { useSettingsStore } from '@/stores/settings'
import { formatWeight, fromKg } from '@/utils/units'
import type { BodyWeightLog } from '@/types'
import { chartTheme, emphasisePoints } from '@/components/progress/chartTheme'

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip, Legend)


/** Formats a YYYY-MM-DD string as a short month + day label, e.g. "Jan 6". */
function formatLabel(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  return new Date(year!, month! - 1, day!).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/**
 * Renders a Chart.js line chart of every logged body weight entry, in chronological
 * order, displayed in the user's preferred unit (kg/lb). Unlike WeightChart (which
 * shows weekly-aggregated exercise performance), this plots raw log entries with no
 * bucketing. The latest reading leads as a big figure (with the change since the first
 * entry) and is the green point on the line, so "where am I now" reads before the trend.
 */
export function BodyWeightChart({ logs }: { logs: BodyWeightLog[] }) {
  const theme = chartTheme()
  const weightUnit = useSettingsStore((s) => s.weightUnit)

  const sortedLogs = [...logs].sort((a, b) => a.date.localeCompare(b.date))
  const hasData = sortedLogs.length > 0
  const values = sortedLogs.map((l) => fromKg(l.weightKg, weightUnit))
  const first = sortedLogs[0]
  const latest = sortedLogs[sortedLogs.length - 1]
  const changeKg = first && latest && sortedLogs.length > 1 ? latest.weightKg - first.weightKg : null

  return (
    <div>
      {latest && (
        <div className={`stat-row mb-6 ${changeKg === null ? 'grid-cols-1' : 'grid-cols-2'}`}>
          <div className="stat">
            <p className="stat-num sm:!text-5xl">
              {formatWeight(latest.weightKg, weightUnit)}
              <span className="text-lg text-ink-muted ml-1">{weightUnit}</span>
            </p>
            <p className="stat-label">Latest · {formatLabel(latest.date)}</p>
          </div>
          {changeKg !== null && (
            <div className="stat">
              <p className="stat-num sm:!text-5xl">
                {changeKg >= 0 ? '+' : '−'}
                {formatWeight(Math.abs(changeKg), weightUnit)}
                <span className="text-lg text-ink-muted ml-1">{weightUnit}</span>
              </p>
              <p className="stat-label">Since {formatLabel(first!.date)}</p>
            </div>
          )}
        </div>
      )}
      <h3 className="display text-lg text-ink mb-4">
        Body Weight Over Time ({weightUnit})
      </h3>
      {!hasData ? (
        <p className="py-8 text-ink-faint text-sm">No body weight logged yet</p>
      ) : (
        <div className="relative h-56">
          <Line
            data={{
              labels: sortedLogs.map((l) => formatLabel(l.date)),
              datasets: [
                {
                  label: `Body Weight (${weightUnit})`,
                  data: values,
                  borderColor: theme.line,
                  backgroundColor: theme.fill,
                  ...theme.point,
                  ...emphasisePoints(values, theme),
                  borderWidth: theme.lineWidth,
                  tension: theme.tension,
                  fill: true,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { display: false },
                tooltip: {
                  enabled: true,
                  ...theme.tooltip,
                },
              },
              scales: {
                y: {
                  grid: theme.grid,
                  border: theme.border,
                  ticks: theme.ticks,
                },
                x: {
                  grid: { display: false },
                  border: theme.border,
                  ticks: theme.ticks,
                },
              },
            }}
          />
        </div>
      )}
    </div>
  )
}
