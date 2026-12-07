import { useLayoutEffect, useRef } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { useSettingsStore } from '@/stores/settings'

export type ZoneArtKind = 'plate' | 'barbell' | 'kettlebell' | 'dumbbell' | 'stopwatch'

/** Light fill under the line work, so each piece reads as a solid object, not a wireframe. */
const BODY = { fill: 'currentColor', fillOpacity: 0.1 }

/** Bumper plate, face on: FitTrack's mark, with the name stamped round the rim. */
function Plate() {
  return (
    <g transform="rotate(-14 200 200)">
      <circle cx="200" cy="200" r="190" {...BODY} />
      <circle cx="200" cy="200" r="190" />
      <circle cx="200" cy="200" r="178" strokeWidth="1" />
      <circle cx="200" cy="200" r="128" />
      <circle cx="200" cy="200" r="120" strokeWidth="1" />
      <circle cx="200" cy="200" r="48" {...BODY} />
      <circle cx="200" cy="200" r="48" />
      <circle cx="200" cy="200" r="26" strokeWidth="3" />
      <path id="zone-plate-rim" d="M200 47a153 153 0 1 1 0 306a153 153 0 1 1 0-306" fill="none" stroke="none" />
      <text fill="currentColor" stroke="none" fontFamily="var(--font-mono)" fontSize="22" fontWeight="700" letterSpacing="9">
        <textPath href="#zone-plate-rim">FITTRACK · 20 KG · FITTRACK · 20 KG ·</textPath>
      </text>
    </g>
  )
}

/** One end of a loaded Olympic bar, side on: bar, collar, three plates, the sleeve tip. */
function Barbell() {
  const knurl = Array.from({ length: 14 }, (_, i) => 20 + i * 10)
  return (
    <g transform="rotate(-20 200 200)">
      <rect x="-40" y="192" width="230" height="16" {...BODY} />
      <rect x="-40" y="192" width="230" height="16" />
      {knurl.map((x) => (
        <path key={x} d={`M${x} 194l6 12`} strokeWidth="1" />
      ))}
      <rect x="190" y="178" width="22" height="44" rx="3" />
      <rect x="216" y="20" width="34" height="360" rx="6" {...BODY} />
      <rect x="216" y="20" width="34" height="360" rx="6" />
      <rect x="254" y="52" width="30" height="296" rx="6" {...BODY} />
      <rect x="254" y="52" width="30" height="296" rx="6" />
      <rect x="288" y="98" width="22" height="204" rx="5" {...BODY} />
      <rect x="288" y="98" width="22" height="204" rx="5" />
      <rect x="314" y="186" width="70" height="28" rx="3" />
      <path d="M233 40v320M269 70v260" strokeWidth="1" />
    </g>
  )
}

/** Competition kettlebell, its weight stamped on the belly. */
function Kettlebell() {
  return (
    <g transform="rotate(8 200 220)">
      <path d="M142 176C128 52 272 52 258 176" strokeWidth="26" strokeLinecap="round" />
      <path d="M142 176C128 52 272 52 258 176" strokeWidth="2" stroke="var(--color-canvas)" strokeLinecap="round" />
      <path d="M124.5 320A110 110 0 1 1 275.5 320Z" {...BODY} />
      <path d="M124.5 320A110 110 0 1 1 275.5 320Z" />
      <path d="M118 320h164" strokeWidth="4" strokeLinecap="round" />
      <circle cx="200" cy="240" r="58" strokeWidth="1" />
      <text x="200" y="262" textAnchor="middle" fill="currentColor" stroke="none" fontFamily="var(--font-mono)" fontSize="60" fontWeight="700">
        24
      </text>
    </g>
  )
}

/** Hex dumbbell, angled as if just set down. */
function Dumbbell() {
  const hex = (cx: number) => {
    const pts = Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i
      return `${cx + 46 * Math.cos(a)},${200 + 92 * Math.sin(a)}`
    })
    return pts.join(' ')
  }
  const knurl = Array.from({ length: 10 }, (_, i) => 150 + i * 10)
  return (
    <g transform="translate(-60 10) rotate(-16 200 200)">
      <rect x="110" y="188" width="180" height="24" rx="4" {...BODY} />
      <rect x="110" y="188" width="180" height="24" rx="4" />
      {knurl.map((x) => (
        <path key={x} d={`M${x} 191l6 18`} strokeWidth="1" />
      ))}
      <polygon points={hex(72)} {...BODY} />
      <polygon points={hex(72)} />
      <polygon points={hex(328)} {...BODY} />
      <polygon points={hex(328)} />
      <path d="M49 108v184M305 108v184M95 108v184M351 108v184" strokeWidth="1" />
    </g>
  )
}

/**
 * Rest-timer stopwatch. Its hand sweeps round a 60-second dial to the user's rest-timer
 * setting (90s ends at the 30 mark after one and a half turns), so the one drawing that can
 * show something true does.
 */
function Stopwatch() {
  const restDuration = useSettingsStore((s) => s.restDuration)
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 60
    const inner = i % 5 === 0 ? 118 : 128
    return `M${200 + inner * Math.sin(a)} ${222 - inner * Math.cos(a)}L${200 + 138 * Math.sin(a)} ${222 - 138 * Math.cos(a)}`
  })
  return (
    <g transform="rotate(10 200 220)">
      <rect x="182" y="30" width="36" height="26" rx="4" {...BODY} />
      <rect x="182" y="30" width="36" height="26" rx="4" />
      <path d="M192 56v16M208 56v16" />
      <path d="M298 92l22-22 18 18-22 22" />
      <circle cx="200" cy="222" r="156" {...BODY} />
      <circle cx="200" cy="222" r="156" />
      <circle cx="200" cy="222" r="146" strokeWidth="1" />
      <path d={ticks.join('')} strokeWidth="2" />
      <g className="zone-art-hand" style={{ '--sweep': `${restDuration * 6}deg` } as CSSProperties}>
        <path d="M200 222V94" strokeWidth="5" strokeLinecap="round" />
      </g>
      <circle cx="200" cy="222" r="10" fill="currentColor" />
    </g>
  )
}

const ART: Record<ZoneArtKind, () => ReactNode> = {
  plate: Plate,
  barbell: Barbell,
  kettlebell: Kettlebell,
  dumbbell: Dumbbell,
  stopwatch: Stopwatch,
}

/**
 * The tab's backdrop drawing: a piece of gym equipment for that area, in line work tinted
 * with the zone hue (`.zone-art` in index.css). Drawn as plain SVG geometry rather than a
 * picture, so it stays crisp at any size and costs nothing to render. Decoration only, so
 * it is hidden from assistive tech.
 *
 * Each time a tab opens (the layout keys this by tab) its lines trace themselves on, one
 * after another, then hold still. The trace needs every stroke's real length, measured
 * here before the first paint; `pathLength="1"` would be simpler but older WebKit ignores
 * it on circles and rects and would draw them dotted.
 */
export function ZoneArt({ kind }: { kind: ZoneArtKind }) {
  const Drawing = ART[kind]
  const svgRef = useRef<SVGSVGElement>(null)

  useLayoutEffect(() => {
    const shapes = svgRef.current?.querySelectorAll<SVGGeometryElement>('path, circle, rect, polygon') ?? []
    shapes.forEach((shape, i) => {
      if (typeof shape.getTotalLength !== 'function' || shape.getAttribute('stroke') === 'none') return
      shape.style.setProperty('--len', `${Math.ceil(shape.getTotalLength())}`)
      shape.style.setProperty('--i', `${i}`)
    })
  }, [kind])

  return (
    <div className="zone-art" aria-hidden="true" data-art={kind}>
      <svg ref={svgRef} viewBox="0 0 400 400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <Drawing />
      </svg>
    </div>
  )
}
