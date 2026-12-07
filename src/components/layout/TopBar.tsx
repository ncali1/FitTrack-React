import { useState } from 'react'
import { createPortal } from 'react-dom'
import { User, Settings } from 'lucide-react'
import { useUIStore } from '@/stores/ui'
import { useSettingsStore } from '@/stores/settings'
import { useAuthStore } from '@/stores/auth'
import { ChangePasswordModal } from '@/components/auth/ChangePasswordModal'
import { reportSignOutFailure } from '@/components/auth/reportSignOutFailure'
import { SettingsPage } from '@/components/settings/SettingsPage'
import { TABS } from './tabs'
import { BrandLogo } from './BrandLogo'

/**
 * Sticky top header: the logo on a translucent bar that lets the zone's light show
 * through (blurred so content scrolling under it stays out of the way), and on
 * sm+ viewports an underlined desktop tab row. On mobile the primary navigation instead lives in BottomNav. The settings gear
 * always opens SettingsPage regardless of auth state, since those are local device
 * preferences. When cloud sync is configured and the user is signed in, also shows an
 * account menu button (synced indicator, change password, sign out) as a dropdown to
 * keep the header compact.
 */
export function TopBar() {
  const activeTab = useUIStore((s) => s.activeTab)
  const setActiveTab = useUIStore((s) => s.setActiveTab)
  const weightUnit = useSettingsStore((s) => s.weightUnit)
  const toggleWeightUnit = useSettingsStore((s) => s.toggleWeightUnit)

  const cloudEnabled = useAuthStore((s) => s.cloudEnabled)
  const isAuthenticated = useAuthStore((s) => s.user !== null)
  const signOut = useAuthStore((s) => s.signOut)

  const [showAccountMenu, setShowAccountMenu] = useState(false)
  const [showChangePassword, setShowChangePassword] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  const openChangePassword = () => {
    setShowChangePassword(true)
    setShowAccountMenu(false)
  }

  const handleSignOut = () => {
    setShowAccountMenu(false)
    signOut().catch(reportSignOutFailure)
  }

  return (
    <header className="sticky top-0 z-40 pwa-safe-top bg-canvas/70 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-3">
          {/* Brand */}
          <BrandLogo className="flex-shrink-0" />

          {/* Desktop nav — min-w-0 lets it shrink instead of overflowing onto neighbors;
              overflow-x-auto is a safety net so a future tab addition scrolls instead of clipping */}
          <nav className="hidden sm:flex items-center gap-1 min-w-0 overflow-x-auto no-scrollbar" aria-label="Primary">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                aria-current={activeTab === tab.id ? 'page' : undefined}
                className={
                  activeTab === tab.id
                    ? 'h-14 px-3 font-mono text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap border-b-2 border-zone text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400'
                    : 'h-14 px-3 font-mono text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap border-b-2 border-transparent text-ink-muted hover:text-ink transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400'
                }
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Utility controls */}
          <div className="flex items-center gap-2 justify-end flex-shrink-0 relative">
            <button
              onClick={toggleWeightUnit}
              className="btn-icon !w-auto px-2.5 font-mono text-xs font-semibold"
              title={`Switch to ${weightUnit === 'kg' ? 'lb' : 'kg'}`}
            >
              {weightUnit === 'kg' ? 'KG' : 'LB'}
            </button>

            <button onClick={() => setShowSettings(true)} className="btn-icon" aria-label="Settings">
              <Settings size={18} strokeWidth={2} />
            </button>

            {cloudEnabled && isAuthenticated && (
              <>
                <button
                  onClick={() => setShowAccountMenu((v) => !v)}
                  className="btn-icon"
                  aria-label="Account menu"
                  aria-expanded={showAccountMenu}
                >
                  <User size={18} strokeWidth={2} />
                </button>

                {showAccountMenu && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowAccountMenu(false)} />
                    <div className="absolute right-0 top-full mt-2 w-56 bg-canvas border border-surface-border rounded-sm p-2 z-20 space-y-1">
                      <div className="badge-mark w-full justify-center">Synced with the cloud</div>
                      <button onClick={openChangePassword} className="btn-ghost w-full !justify-start text-sm">
                        Change password
                      </button>
                      <button onClick={handleSignOut} className="btn-ghost w-full !justify-start text-sm">
                        Sign out
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/*
        Portaled to <body> — this header has `backdrop-blur-lg` (a backdrop-filter), which
        creates a new containing block for descendant `position: fixed` elements per the CSS
        spec. Without the portal, the modal's "fixed, fill the viewport" overlay instead
        resolves against this 64px-tall sticky header, so it renders squashed into the top
        of the screen with most of it clipped off-screen.
      */}
      {showChangePassword &&
        createPortal(<ChangePasswordModal onClose={() => setShowChangePassword(false)} />, document.body)}
      {showSettings && createPortal(<SettingsPage onClose={() => setShowSettings(false)} />, document.body)}
    </header>
  )
}
