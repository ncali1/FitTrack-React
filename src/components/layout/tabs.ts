import { Home, Dumbbell, Library, TrendingUp, User } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ZoneArtKind } from './ZoneArt'

export interface TabDef {
  id: string
  label: string
  icon: LucideIcon
  /** The piece of equipment drawn behind this tab's content. */
  art: ZoneArtKind
  /** Large title drawn by the layout; tabs that set their own headline leave it out. */
  title?: string
}

/**
 * Primary navigation tabs, shared between TopBar (desktop) and BottomNav (mobile). Each tab
 * is also a "zone": its id selects a hue in `index.css` (`[data-zone]`), and `art` picks the
 * equipment drawn behind its content, so every area is recognisable at a
 * glance before any text is read.
 */
export const TABS: TabDef[] = [
  { id: 'home', label: 'Home', icon: Home, art: 'plate' },
  { id: 'train', label: 'Train', icon: Dumbbell, art: 'barbell' },
  { id: 'library', label: 'Library', icon: Library, art: 'kettlebell', title: 'Library' },
  { id: 'progress', label: 'Progress', icon: TrendingUp, art: 'dumbbell', title: 'Progress' },
  { id: 'profile', label: 'Profile', icon: User, art: 'stopwatch', title: 'Profile' },
]
