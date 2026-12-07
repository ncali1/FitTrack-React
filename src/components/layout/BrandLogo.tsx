import markUrl from '@/assets/brand-mark.svg'

/**
 * FitTrack's logo: the F whose middle bar rises into a green arrow, inside a broken ring,
 * beside the wide italic wordmark. The mark lives in one SVG file that the app icons are
 * also rendered from (resources/icon.png → scripts/generate-icons.py), so the header and
 * the home-screen icon can't drift apart. Archivo ships no italic, so the wordmark is
 * slanted with a skew at its widest width.
 */
export function BrandLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} role="img" aria-label="FitTrack">
      <img src={markUrl} alt="" className="h-9 w-auto -my-1" />
      <span
        className="font-sans font-black uppercase text-[1.05rem] leading-none tracking-[0.02em] text-ink -skew-x-12 whitespace-nowrap [font-stretch:125%]"
        aria-hidden="true"
      >
        Fit Track
      </span>
    </span>
  )
}

/** The mark alone, for places with room for a large emblem but not the wordmark. */
export function BrandMark({ className = '' }: { className?: string }) {
  return <img src={markUrl} alt="" className={className} />
}
