import type { ReactNode } from 'react'

import { SafeImage } from '@/components/ui/SafeImage'
import type { SkillItem } from '@/lib/skillItems'

type SkillLogoProps = {
  className: string
  /** Without a logo. By default the name, where nothing else shows it. */
  fallback?: ReactNode
  item: SkillItem
  size: number
}

/** The logo inside a moving piece. */
export function SkillLogo({
  className,
  item,
  fallback = item.featured ? null : <span>{item.name}</span>,
  size,
}: SkillLogoProps) {
  if (!item.logo) {
    return fallback
  }

  return (
    <SafeImage
      alt=""
      className={`pointer-events-none object-contain ${className}${item.invertLogo ? ' dark:invert' : ''}`}
      draggable={false}
      fallback={fallback}
      height={size}
      // The pieces are only drawn as the section comes near, and they start out
      // of view: lazy, their logos would load after they have landed.
      loading="eager"
      src={item.logo}
      width={size}
    />
  )
}
