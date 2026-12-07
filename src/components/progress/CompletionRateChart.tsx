import { Bar } from 'react-chartjs-2'
import { Chart, BarController, BarElement, LinearScale, CategoryScale, Tooltip, Legend } from 'chart.js'
import { chartTheme, emphasiseLatestBar } from './chartTheme'

Chart.register(BarController, BarElement, LinearScale, CategoryScale, Tooltip, Legend)


interface WeeklyDataPoint {
  weekLabel: string
  completionRate: number
}

/**
 * Renders a Chart.js bar chart of weekly completion rate percentages (0-100). Past weeks sit
 * in the zone hue and the latest week is solid green, so this week stands out.
 */
export function CompletionRateChart({ data }: { data: WeeklyDataPoint[] }) {
  const theme = chartTheme()
  return (
    <div className="card-pad">
      <h3 className="display text-lg text-ink mb-4">Weekly Completion Rate</h3>
      {data.length === 0 ? (
        <p className="py-8 text-ink-faint text-sm">No data available</p>
      ) : (
        <div className="relative h-52">
          <Bar
            data={{
              labels: data.map((d) => d.weekLabel),
              datasets: [
                {
                  label: 'Completion Rate (%)',
                  data: data.map((d) => d.completionRate),
                  backgroundColor: emphasiseLatestBar(data.length, theme),
                  borderWidth: 0,
                  borderRadius: 0,
                  maxBarThickness: 36,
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
                  max: 100,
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
