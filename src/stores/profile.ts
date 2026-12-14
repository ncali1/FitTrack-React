import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Longest name accepted, so it still fits the Profile header on a small phone. */
export const MAX_DISPLAY_NAME_LENGTH = 40

interface ProfileState {
  /** What the app calls the user; empty means fall back to the account email, then "You". */
  displayName: string
  /** A small square JPEG as a data URL (see `avatarImage.ts`); `null` shows the initial instead. */
  avatar: string | null

  setDisplayName: (name: string) => void
  setAvatar: (dataUrl: string | null) => void
  /** Forgets the name and photo — part of "Delete all my data". */
  clearProfile: () => void
}

/**
 * The user's name and photo for the Profile header. Kept in localStorage on this device
 * (like preferences) rather than as a synced record: it's cosmetic, works with no account,
 * and the photo is resized small enough that localStorage holds it comfortably. Unlike
 * preferences it is personal, so "Delete all my data" clears it too.
 */
export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      displayName: '',
      avatar: null,

      setDisplayName: (name) => set({ displayName: name.trim().slice(0, MAX_DISPLAY_NAME_LENGTH) }),
      setAvatar: (dataUrl) => set({ avatar: dataUrl }),
      clearProfile: () => set({ displayName: '', avatar: null }),
    }),
    { name: 'fittrack-profile' }
  )
)

/** The name to show: the chosen name, else the account email, else "You". */
export function resolveDisplayName(displayName: string, email: string | null): string {
  return displayName.trim() || email || 'You'
}
