'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

import { LinkPending } from '@/components/ui/LinkPending'
import { PAGE_BACK, SECTION_BACK, SECTION_FORWARD } from '@/lib/motion/pageTransitions'
import { scrollToTop } from './scrollToTop'

type SectionPageLinkProps = {
  children: ReactNode
  homeHref: string
  pageHref: string
  /** The menu's pages, in order: going right in the menu slides forward. */
  pages: string[]
  sectionHref: string
}

const isUnder = (pathname: string, page: string) => pathname.startsWith(`${page}/`)

/** How the page slides, if it does: only between pages of the menu. */
function transitionTypes(pathname: string, pageHref: string, pages: string[]) {
  // Up from one of its own entries, whose image goes back into its card.
  if (isUnder(pathname, pageHref)) {
    return PAGE_BACK
  }

  const from = pages.findIndex((page) => pathname === page || isUnder(pathname, page))

  if (from === -1) {
    return undefined
  }

  return from < pages.indexOf(pageHref) ? SECTION_FORWARD : SECTION_BACK
}

/**
 * One header link for a homepage section that also has its own page: on the
 * homepage it scrolls to the section, from anywhere else it opens the page —
 * and on that page, goes back up to its top.
 * Two links with nearly the same name would crowd the menu.
 */
export function SectionPageLink({
  children,
  homeHref,
  pageHref,
  pages,
  sectionHref,
}: SectionPageLinkProps) {
  const pathname = usePathname()

  return (
    <Link
      href={pathname === homeHref ? sectionHref : pageHref}
      onClick={(event) => {
        if (pathname === pageHref) {
          scrollToTop(event, pageHref)
        }
      }}
      transitionTypes={transitionTypes(pathname, pageHref, pages)}
    >
      {children}
      <LinkPending />
    </Link>
  )
}
