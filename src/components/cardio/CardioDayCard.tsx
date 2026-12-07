import { useState } from 'react'
import { HeartPulse, Plus } from 'lucide-react'
import { useCardioStore } from '@/stores/cardio'
import { useSettingsStore } from '@/stores/settings'
import { CARDIO_TYPES, formatDistance, formatDuration, formatPace } from '@/utils/cardio'
import type { CardioSession } from '@/types'
import { CardioForm } from './CardioForm'

/**
 * One cardio session as a tappable ruled-list row, optionally labelled with its date: the
 * type in condensed caps, the numbers in mono. Place it inside a `list-ruled` container.
 */
export function CardioSessionRow({
  session,
  dateLabel,
  onClick,
}: {
  session: CardioSession
  dateLabel?: string
  onClick: () => void
}) {
  const distanceUnit = useSettingsStore((s) => s.distanceUnit)
  const pace = formatPace(session, distanceUnit)
  const details = [
    formatDuration(session.durationSeconds),
    session.distanceKm ? formatDistance(session.distanceKm, distanceUnit) : null,
    pace,
  ].filter(Boolean)

  return (
    <button
      onClick={onClick}
      className="list-row row-press w-full text-left"
      aria-label={`Edit ${CARDIO_TYPES[session.type].label} cardio`}
    >
      <HeartPulse size={20} strokeWidth={2} className="text-ink-muted flex-none" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <div className="display text-lg text-ink">{CARDIO_TYPES[session.type].label}</div>
        <div className="num text-xs text-ink-muted truncate mt-0.5">{details.join(' · ')}</div>
      </div>
      {(dateLabel || session.avgHeartRate) && (
        <div className="text-right flex-none">
          {dateLabel && <div className="eyebrow">{dateLabel}</div>}
          {session.avgHeartRate && <div className="num text-xs text-ink-faint mt-0.5">{session.avgHeartRate} bpm</div>}
        </div>
      )}
    </button>
  )
}

/**
 * The Train tab's cardio section for the selected date: the sessions logged that day
 * (tap one to edit it) and a button to log another.
 */
export function CardioDayCard({ date }: { date: string }) {
  const sessions = useCardioStore((s) => s.sessions)
  const daySessions = sessions.filter((s) => s.date === date).sort((a, b) => a.createdAt - b.createdAt)

  /** `'new'` while logging, a session while editing it, else null. */
  const [editing, setEditing] = useState<CardioSession | 'new' | null>(null)

  return (
    <section>
      <div className="flex items-center justify-between gap-3 mb-3">
        <h3 className="section-title">Cardio</h3>
        <button onClick={() => setEditing('new')} className="btn-ghost !text-accent-400 !px-2">
          <Plus size={16} strokeWidth={2.5} />
          Log cardio
        </button>
      </div>

      {daySessions.length === 0 ? (
        <p className="border-t border-surface-border pt-3.5 text-sm text-ink-muted">No cardio logged for this day.</p>
      ) : (
        <div className="list-ruled">
          {daySessions.map((session) => (
            <CardioSessionRow key={session.id} session={session} onClick={() => setEditing(session)} />
          ))}
        </div>
      )}

      {editing && (
        <CardioForm
          session={editing === 'new' ? undefined : editing}
          defaultDate={date}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  )
}
