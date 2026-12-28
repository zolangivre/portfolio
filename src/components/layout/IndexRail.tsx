import Link from 'next/link'

import type { Dictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import { resolveNavHref, type NavItem } from '@/lib/nav'

type IndexRailProps = {
  dictionary: Dictionary
  items: NavItem[]
  locale: Locale
}

/**
 * Desktop-only vertical rail of soft dots for the homepage's in-page
 * sections. Reuses NavScrollSpy's existing mechanism: it queries every
 * `.site-nav a` on the page and sets `aria-current` on whichever is
 * currently in view, so giving this nav the same class is enough to make
 * the rail light up in sync with the header — no separate scroll tracking
 * needed.
 */
export function IndexRail({ dictionary, items, locale }: IndexRailProps) {
  const anchors = items.filter((item) => item.href.startsWith('#'))

  if (anchors.length === 0) {
    return null
  }

  return (
    <nav aria-label={dictionary.nav.sectionIndexLabel} className="index-rail site-nav">
      <ol>
        {anchors.map((item) => (
          <li key={item.id ?? item.href}>
            <Link href={resolveNavHref(locale, item.href)}>
              <span aria-hidden="true" className="index-rail-num" />
              <span className="index-rail-label">{item.label}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  )
}
