import { useLayoutEffect } from 'react'
import type { ReactNode } from 'react'
import { useUIStore } from '@/stores/ui'
import { TopBar } from './TopBar'
import { BottomNav } from './BottomNav'
import { ZoneArt } from './ZoneArt'
import { TABS } from './tabs'

/**
 * Root page layout. Marks the active tab as a zone (`data-zone`, which sets `--zone` in
 * index.css), lays the zone's lit ground and equipment drawing behind the content, and draws the
 * tab's large title for tabs that don't set their own headline. Renders the TopBar and, on
 * small screens, the fixed BottomNav, with bottom padding to clear it.
 */
export function Layout({ children }: { children: ReactNode }) {
  const activeTab = useUIStore((s) => s.activeTab)
  const tab = TABS.find((t) => t.id === activeTab) ?? TABS[0]

  // Mirror the zone onto <html> so sheets portaled to <body> pick up the hue as well. A layout
  // effect, so the hue has switched before the new tab paints (charts read it while drawing).
  useLayoutEffect(() => {
    document.documentElement.dataset.zone = tab.id
  }, [tab.id])

  return (
    <div className="zone min-h-screen flex flex-col" data-zone={tab.id}>
      <div className="zone-ground" aria-hidden="true" />
      <TopBar />
      <main className="relative flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 sm:pb-10">
        <ZoneArt key={tab.id} kind={tab.art} />
        <div className="relative">
          {tab.title && <h1 className="page-title">{tab.title}</h1>}
          {children}
        </div>
      </main>
      <BottomNav />
    </div>
  )
}
