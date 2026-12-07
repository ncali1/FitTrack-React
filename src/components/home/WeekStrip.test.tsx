/** Home's week strip reads each day's progress out as one labelled image. */
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { WeekStrip } from './WeekStrip'

describe('WeekStrip', () => {
  it('describes done, partial and rest days for screen readers', () => {
    render(
      <WeekStrip
        today="tuesday"
        breakdown={{
          monday: { assigned: 3, completed: 3 },
          tuesday: { assigned: 4, completed: 1 },
          wednesday: { assigned: 0, completed: 0 },
        }}
      />
    )

    const strip = screen.getByRole('img')
    expect(strip).toHaveAccessibleName(/Mon 3 of 3 done, Tue 1 of 4 done, Wed rest/)
    expect(strip).toHaveAccessibleName(/Sun rest$/)
  })
})
