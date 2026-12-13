import { useCallback, useEffect, useRef, useState } from 'react'
import { useSettingsStore } from '@/stores/settings'
import { useKeepAwake } from '@/hooks/useKeepAwake'
import { playCue, primeCue } from '@/services/restAlert'

/** How often the running clock redraws; finer than a second so it never visibly skips one. */
const TICK_MS = 250

/**
 * A stopwatch for a timed hold (plank, wall sit). It counts up from Start so a hold that
 * runs past the target is still measured, and cues once (beep / buzz per Preferences) when
 * the target is reached. Elapsed time is derived from the wall-clock start rather than
 * counted per tick, so throttled timers or a brief trip away from the app don't lose time.
 * Keeps the screen awake while running, if that preference is on.
 */
export function useHoldTimer(targetSeconds: number) {
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const cuedRef = useRef(false)

  useKeepAwake(useSettingsStore((s) => s.keepScreenAwake) && startedAt !== null)

  useEffect(() => {
    if (startedAt === null) return
    const tick = () => setNow(Date.now())
    const id = window.setInterval(tick, TICK_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [startedAt])

  const elapsedSeconds = startedAt === null ? 0 : Math.max(0, (now - startedAt) / 1000)

  useEffect(() => {
    if (startedAt === null || cuedRef.current || elapsedSeconds < targetSeconds) return
    cuedRef.current = true
    playCue()
  }, [startedAt, elapsedSeconds, targetSeconds])

  const start = useCallback(() => {
    primeCue()
    cuedRef.current = false
    const t = Date.now()
    setNow(t)
    setStartedAt(t)
  }, [])

  /** Stops the clock and returns the whole seconds held (at least 1). */
  const stop = useCallback((): number => {
    const held = startedAt === null ? 0 : Math.max(1, Math.round((Date.now() - startedAt) / 1000))
    setStartedAt(null)
    return held
  }, [startedAt])

  return { running: startedAt !== null, elapsedSeconds, start, stop }
}
