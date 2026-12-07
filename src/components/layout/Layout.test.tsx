/**
 * Zones: each tab lights the layout with its own hue (`data-zone`), draws its own piece of
 * equipment behind the content, and — where the screen has no headline of its own — a large
 * page title.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Layout } from './Layout'
import { useUIStore } from '@/stores/ui'
import { useSettingsStore } from '@/stores/settings'

const INITIAL = useUIStore.getState()
const INITIAL_SETTINGS = useSettingsStore.getState()

const zoneOf = (container: HTMLElement) => container.querySelector('[data-zone]')?.getAttribute('data-zone')
const artOf = (container: HTMLElement) => container.querySelector('[data-art]')?.getAttribute('data-art')

describe('Layout zones', () => {
  beforeEach(() => {
    useUIStore.setState(INITIAL, true)
    useSettingsStore.setState(INITIAL_SETTINGS, true)
  })

  it('switches zone, title and drawing when another tab is opened', async () => {
    const user = userEvent.setup()
    const { container } = render(<Layout>content</Layout>)

    expect(zoneOf(container)).toBe('home')
    expect(artOf(container)).toBe('plate')
    // Home sets its own headline, so the layout draws none.
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull()

    const nav = screen.getAllByRole('navigation', { name: 'Primary' }).at(-1)!
    await user.click(within(nav).getByRole('button', { name: 'Library' }))

    expect(zoneOf(container)).toBe('library')
    expect(artOf(container)).toBe('kettlebell')
    expect(screen.getByRole('heading', { level: 1, name: 'Library' })).toBeTruthy()
  })

  it('keeps the drawing out of the accessibility tree', () => {
    useUIStore.setState({ activeTab: 'profile' })
    const { container } = render(<Layout>content</Layout>)
    expect(container.querySelector('[data-art="stopwatch"]')?.getAttribute('aria-hidden')).toBe('true')
  })

  it("points the stopwatch hand at the user's rest-timer setting", () => {
    useSettingsStore.setState({ restDuration: 120 })
    useUIStore.setState({ activeTab: 'profile' })
    const { container } = render(<Layout>content</Layout>)
    // 6° per second on a 60-second dial: two minutes is two full turns.
    expect(container.querySelector<SVGGElement>('.zone-art-hand')?.style.getPropertyValue('--sweep')).toBe('720deg')
  })
})
