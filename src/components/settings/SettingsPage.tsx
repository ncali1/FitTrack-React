import { X } from 'lucide-react'
import { useSettingsStore } from '@/stores/settings'
import { BackupControls } from './BackupControls'
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock'

const REST_PRESETS = [30, 60, 90, 120, 180]

/**
 * Selected options are chips, not primary buttons: green fill marks the current choice,
 * and the sheet keeps no competing solid call to action.
 */
const optionClass = (active: boolean) => `chip min-h-11 px-3 !text-xs${active ? ' chip-on' : ' text-ink'}`

/**
 * Consolidated local-device preferences: weight unit, default rest timer duration,
 * workout reminders, and data export/import. Portaled to document.body (same as
 * ChangePasswordModal) to avoid TopBar's backdrop-blur creating a containing block that
 * would clip the overlay. Opened from a gear icon that's always visible in TopBar, since
 * these preferences are per-device and don't require signing in.
 */
export function SettingsPage({ onClose }: { onClose: () => void }) {
  useBodyScrollLock()
  const weightUnit = useSettingsStore((s) => s.weightUnit)
  const toggleWeightUnit = useSettingsStore((s) => s.toggleWeightUnit)
  const restDuration = useSettingsStore((s) => s.restDuration)
  const setRestDuration = useSettingsStore((s) => s.setRestDuration)
  const remindersEnabled = useSettingsStore((s) => s.remindersEnabled)
  const setRemindersEnabled = useSettingsStore((s) => s.setRemindersEnabled)

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal-panel">
        <div className="px-5 pt-5 pb-6 sm:px-6">
          <div className="section-header mb-4">
            <h2 className="display text-4xl text-ink">Settings</h2>
            <button onClick={onClose} className="btn-icon -mr-2.5" aria-label="Close">
              <X size={20} strokeWidth={2} />
            </button>
          </div>

          <div className="list-ruled">
            {/* Weight unit */}
            <div className="py-5">
              <span className="field-label">Weight Unit</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => weightUnit !== 'kg' && toggleWeightUnit()}
                  aria-pressed={weightUnit === 'kg'}
                  className={optionClass(weightUnit === 'kg')}
                >
                  Kilograms (kg)
                </button>
                <button
                  onClick={() => weightUnit !== 'lb' && toggleWeightUnit()}
                  aria-pressed={weightUnit === 'lb'}
                  className={optionClass(weightUnit === 'lb')}
                >
                  Pounds (lb)
                </button>
              </div>
            </div>

            {/* Rest timer duration */}
            <div className="py-5">
              <span className="field-label">Default Rest Timer</span>
              <div className="grid grid-cols-5 gap-1.5">
                {REST_PRESETS.map((seconds) => (
                  <button
                    key={seconds}
                    onClick={() => setRestDuration(seconds)}
                    aria-pressed={restDuration === seconds}
                    className={`${optionClass(restDuration === seconds)} !text-sm`}
                  >
                    {seconds}s
                  </button>
                ))}
              </div>
            </div>

            {/* Workout reminders */}
            <div className="py-5">
              <span className="field-label">Workout Reminders</span>
              <button
                onClick={() => setRemindersEnabled(!remindersEnabled)}
                aria-pressed={remindersEnabled === true}
                className={`${optionClass(remindersEnabled === true)} w-full`}
              >
                {remindersEnabled === true ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            {/* Data export / import */}
            <div className="py-5">
              <span className="field-label">Backup</span>
              <BackupControls />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
