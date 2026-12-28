'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { MouseEvent, ReactNode } from 'react'

import { scrollToTop } from './scrollToTop'

type LogoLinkProps = {
  ariaLabel: string
  children: ReactNode
  className: string
  href: string
}

/**
 * The logo goes home — and, when you're already home, back to the top, the
 * way tapping an iPhone's status bar scrolls a page back up. Otherwise it's
 * a plain link (new tabs, modified clicks and other pages are untouched).
 */
export function LogoLink({ ariaLabel, children, className, href }: LogoLinkProps) {
  const pathname = usePathname()

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (pathname === href) {
      scrollToTop(event, href)
    }
  }

  return (
    <Link aria-label={ariaLabel} className={className} href={href} onClick={onClick}>
      {children}
    </Link>
  )
}
