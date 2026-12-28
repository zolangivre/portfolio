'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

type SectionPageLinkProps = {
  children: ReactNode
  homeHref: string
  pageHref: string
  sectionHref: string
}

/**
 * One header link for a homepage section that also has its own page: on the
 * homepage it scrolls to the section, from anywhere else it opens the page.
 * Two links with nearly the same name would crowd the menu.
 */
export function SectionPageLink({
  children,
  homeHref,
  pageHref,
  sectionHref,
}: SectionPageLinkProps) {
  const pathname = usePathname()

  return <Link href={pathname === homeHref ? sectionHref : pageHref}>{children}</Link>
}
