import { describe, it, expect } from 'vitest'
import { formatClock, formatDuration, formatLoggedSets, formatTarget, isTimed } from './exerciseTarget'

describe('exerciseTarget', () => {
  it('treats only a positive targetSeconds as timed', () => {
    expect(isTimed({ targetSeconds: 45 })).toBe(true)
    expect(isTimed({})).toBe(false)
    expect(isTimed({ targetSeconds: 0 })).toBe(false)
  })

  it('formats durations as seconds under a minute and m:ss above', () => {
    expect(formatDuration(45)).toBe('45s')
    expect(formatDuration(60)).toBe('1:00')
    expect(formatDuration(95)).toBe('1:35')
  })

  it('formats the running clock with a fixed m:ss shape', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(9.9)).toBe('0:09')
    expect(formatClock(125)).toBe('2:05')
  })

  it('formats targets for reps and holds', () => {
    expect(formatTarget({ targetSets: 3, targetReps: 10 })).toBe('3×10')
    expect(formatTarget({ targetSets: 3, targetReps: 1, targetSeconds: 45 })).toBe('3×45s')
    expect(formatTarget({ targetSets: 4, targetReps: 8 }, ' × ')).toBe('4 × 8')
  })

  it('formats a logged entry, preferring the hold when present', () => {
    expect(formatLoggedSets({ actualSets: 3, actualReps: 10 })).toBe('3 × 10')
    expect(formatLoggedSets({ actualSets: 3, actualSeconds: 50 })).toBe('3 × 50s')
    expect(formatLoggedSets({ actualReps: 10 })).toBeNull()
  })
})
