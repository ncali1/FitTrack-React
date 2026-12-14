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
import { chartTheme, emphasisePoints } from './chartTheme'

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip, Legend)


interface WeeklyDataPoint {
  weekLabel: string
  averageReps: number
}

/**
 * Renders a Chart.js line chart of average reps per week for the selected exercise, with the
 * best week marked in yellow and the latest in green. For a timed exercise (`timed`) the
 * values are average seconds held, and the chart is titled for hold time instead.
 */
export function RepsChart({
  data,
  exerciseName,
  timed = false,
}: {
  data: WeeklyDataPoint[]
  exerciseName: string
  timed?: boolean
}) {
  const theme = chartTheme()
  const values = data.map((d) => d.averageReps)
  return (
    <div className="card-pad">
      <h3 className="display text-lg text-ink mb-4">{timed ? 'Hold Time Over Time' : 'Reps Over Time'}</h3>
      {data.length === 0 ? (
        <p className="py-8 text-ink-faint text-sm">No data available</p>
      ) : (
        <div className="relative h-52">
          <Line
            data={{
              labels: data.map((d) => d.weekLabel),
              datasets: [
                {
                  label: `${exerciseName} - ${timed ? 'Seconds' : 'Reps'}`,
                  data: values,
                  borderColor: theme.line,
                  backgroundColor: theme.fill,
                  ...theme.point,
                  ...emphasisePoints(values, theme, { markBest: true }),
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
                  beginAtZero: true,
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
