'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { PAGE_BACK, SECTION_BACK } from '@/lib/motion/pageTransitions'
import { originOf, requestReturn } from '@/lib/navigationMemory'

import { LinkPending } from './LinkPending'

type Target = { href: string; label: string }

type BackLinkProps = {
  /** A project's or entry's own card: on screen once back, its image morphs into it. */
  cardId?: string
  home: Target
  /** The page of the list; without it, this is the list and only home is left. */
  list?: Target
}

/**
 * The way back to where the visitor was, at the height they left it: the home
 * page if they came from there, the list otherwise (from the list, a search
 * engine, a shared link).
 *
 * The addresses lead somewhere sensible on their own (a section, a card), for
 * a new tab or once the tab has forgotten: RouteScrollManager only prefers
 * the remembered place when it has one.
 */
export function BackLink({ cardId, home, list }: BackLinkProps) {
  const pathname = usePathname()
  // Read once: it's how this page was opened, whatever happens next.
  const [origin] = useState(() => originOf(pathname))
  const target = list && origin === 'list' ? list : home

  return (
    <Link
      className="link-underline text-sm font-medium text-fg-muted transition hover:text-accent"
      href={target.href}
      onNavigate={() => requestReturn(target.href.split('#')[0]!, cardId)}
      // RouteScrollManager places the page.
      scroll={false}
      transitionTypes={list ? PAGE_BACK : SECTION_BACK}
    >
      {target.label}
      <LinkPending />
    </Link>
  )
}
