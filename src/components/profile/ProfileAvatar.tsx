/**
 * The square profile mark: the user's photo if they've set one, otherwise their initial
 * on the zone hue, so the header still marks the Profile zone without a photo.
 */
export function ProfileAvatar({ name, avatar, className = 'w-16 h-16 text-4xl' }: {
  name: string
  avatar: string | null
  className?: string
}) {
  const base = `${className} rounded-sm flex-none overflow-hidden`
  if (avatar) {
    return <img src={avatar} alt="" aria-hidden="true" className={`${base} object-cover border border-surface-border`} />
  }
  return (
    <div
      aria-hidden="true"
      className={`${base} border border-zone/50 bg-zone/15 text-zone flex items-center justify-center display`}
    >
      {name[0]?.toUpperCase() ?? 'Y'}
    </div>
  )
}
