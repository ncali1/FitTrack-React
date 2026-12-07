import { Chart } from 'chart.js'

/**
 * Reads a colour token from index.css at render time — Chart.js draws to a canvas, so it
 * can't use Tailwind classes. Falls back to `fallback` where styles aren't loaded (tests).
 */
function token(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

/** Adds an alpha channel to a `#rrggbb` token so fills can sit under a line. */
function withAlpha(hex: string, alpha: number): string {
  const match = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!match) return hex
  const n = parseInt(match[1], 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

/**
 * Shared "training log" chart styling: straight segments, square markers and mono tick
 * labels, so every chart reads like a plotted logbook column rather than a glossy dashboard.
 *
 * The series is drawn in the Progress zone hue (charts only live on that tab). It reads the
 * named `--color-zone-progress` token rather than `--zone`, because the layout mirrors the
 * zone onto <html> in an effect — a chart rendered during the tab switch would otherwise
 * pick up the previous tab's hue. Green `current` marks the latest point (where you are
 * now) and yellow `mark` the best one, matching what those two colours mean elsewhere.
 * Call inside the component (not at module load) so the CSS has been applied.
 */
export function chartTheme() {
  const line = token('--color-zone-progress', '#f47ab8')
  const current = token('--color-accent', '#9be84a')
  const mark = token('--color-mark', '#ecd54a')
  const canvas = token('--color-canvas', '#0e0e0d')
  const ink = token('--color-ink', '#ece9e2')
  const muted = token('--color-ink-muted', '#a29e95')
  const border = token('--color-surface-border', '#2d2c28')
  const mono = token('--font-mono', 'ui-monospace, monospace')

  Chart.defaults.font.family = mono
  Chart.defaults.font.size = 11

  return {
    line,
    current,
    mark,
    fill: withAlpha(line, 0.12),
    bar: withAlpha(line, 0.55),
    lineWidth: 2.5,
    point: {
      pointStyle: 'rect' as const,
      pointBackgroundColor: line,
      pointBorderColor: canvas,
      pointBorderWidth: 1.5,
      pointRadius: 3.5,
      pointHoverRadius: 6,
    },
    tension: 0,
    tooltip: {
      backgroundColor: canvas,
      titleColor: ink,
      bodyColor: ink,
      borderColor: border,
      borderWidth: 1,
      padding: 10,
      cornerRadius: 2,
    },
    grid: { color: withAlpha(ink, 0.07) },
    border: { color: border },
    ticks: { color: muted },
  }
}

export type ChartTheme = ReturnType<typeof chartTheme>

/**
 * Per-point colours and sizes that call out the latest point (accent green) and, when `markBest`
 * is set, the highest one (yellow; it wins if they coincide, since a new best is the thing
 * worth celebrating). Only styling: the plotted values are untouched.
 */
export function emphasisePoints(values: (number | null)[], theme: ChartTheme, { markBest = false } = {}) {
  let latest = -1
  let best = -1
  values.forEach((v, i) => {
    if (v === null) return
    latest = i
    if (markBest && (best === -1 || v > values[best]!)) best = i
  })
  const colourOf = (i: number) => (i === best ? theme.mark : i === latest ? theme.current : theme.line)
  return {
    pointBackgroundColor: values.map((_, i) => colourOf(i)),
    pointRadius: values.map((_, i) => (i === best || i === latest ? 5.5 : 3.5)),
  }
}

/** Bar colours: every bar in the zone hue, the latest (current) one solid accent green. */
export function emphasiseLatestBar(count: number, theme: ChartTheme): string[] {
  return Array.from({ length: count }, (_, i) => (i === count - 1 ? theme.current : theme.bar))
}
