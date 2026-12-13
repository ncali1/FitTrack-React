import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { Camera, X } from 'lucide-react'
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock'
import { useProfileStore, resolveDisplayName, MAX_DISPLAY_NAME_LENGTH } from '@/stores/profile'
import { resizeImageToAvatar } from '@/services/avatarImage'
import { ProfileAvatar } from './ProfileAvatar'

/**
 * Edit the name and photo shown in the Profile header. Changes are a draft until Save, so
 * picking the wrong photo and closing the sheet leaves the old one in place. The photo comes
 * from a plain file input: on phones it offers the library and camera with no plugin needed.
 */
export function EditProfileSheet({ email, onClose }: { email: string | null; onClose: () => void }) {
  useBodyScrollLock()
  const savedName = useProfileStore((s) => s.displayName)
  const savedAvatar = useProfileStore((s) => s.avatar)
  const setDisplayName = useProfileStore((s) => s.setDisplayName)
  const setAvatar = useProfileStore((s) => s.setAvatar)

  const [name, setName] = useState(savedName)
  const [avatar, setDraftAvatar] = useState(savedAvatar)
  const [processing, setProcessing] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setProcessing(true)
    try {
      setDraftAvatar(await resizeImageToAvatar(file))
    } catch (err) {
      console.error('Failed to read profile photo:', err)
      toast.error('Couldn’t use that photo. Try a different one.')
    } finally {
      setProcessing(false)
      // Clear so picking the same file again still fires a change.
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    setDisplayName(name)
    setAvatar(avatar)
    onClose()
  }

  return createPortal(
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="edit-profile-heading">
        <form onSubmit={save} className="p-6 pb-8">
          <div className="section-header mb-6">
            <h2 id="edit-profile-heading" className="section-title text-2xl">
              Edit profile
            </h2>
            <button type="button" onClick={onClose} className="btn-icon" aria-label="Close">
              <X size={18} strokeWidth={2} />
            </button>
          </div>

          <div className="flex items-center gap-4 mb-6">
            <ProfileAvatar
              name={resolveDisplayName(name, email)}
              avatar={avatar}
              className="w-24 h-24 text-5xl"
            />
            <div className="flex flex-col gap-2 min-w-0">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={processing}
                className="btn-secondary !px-4 text-xs"
              >
                <Camera size={16} strokeWidth={2} />
                {processing ? 'Loading…' : avatar ? 'Change photo' : 'Add photo'}
              </button>
              {avatar && (
                <button type="button" onClick={() => setDraftAvatar(null)} className="btn-ghost !px-4 text-xs">
                  Remove photo
                </button>
              )}
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label="Profile photo"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </div>

          <label htmlFor="profile-name" className="field-label">
            Name
          </label>
          <input
            id="profile-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            type="text"
            autoComplete="nickname"
            maxLength={MAX_DISPLAY_NAME_LENGTH}
            placeholder={email ?? 'What should we call you?'}
            className="field-input w-full"
          />
          <p className="text-xs text-ink-muted mt-1.5">
            Kept on this device only. {email ? 'Leave blank to show your email.' : ''}
          </p>

          <button type="submit" disabled={processing} className="btn-primary w-full mt-6">
            Save
          </button>
        </form>
      </div>
    </div>,
    document.body
  )
}
