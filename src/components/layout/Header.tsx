import Link from 'next/link'

import { Container } from '@/components/ui/Container'
import { LinkPending } from '@/components/ui/LinkPending'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import { resolveNavHref, sectionPageHref, type NavItem } from '@/lib/nav'
import type { Setting } from '@/payload-types'

import { HashScrollHandler } from './HashScrollHandler'
import { HeaderScrollWatcher } from './HeaderScrollWatcher'
import { LanguageSwitcher } from './LanguageSwitcher'
import { LogoLink } from './LogoLink'
import { NavIndicator } from './NavIndicator'
import { NavScrollSpy } from './NavScrollSpy'
import { MobileNavToggle } from './MobileNavToggle'
import { RouteScrollManager } from './RouteScrollManager'
import { SectionPageLink } from './SectionPageLink'
import { ThemeToggle } from './ThemeToggle'
import { TransitionClicks } from './TransitionClicks'

type HeaderProps = {
  dictionary: Dictionary
  items: NavItem[]
  locale: Locale
  settings: Setting | null
}

export function Header({ dictionary, items, locale, settings }: HeaderProps) {
  const name = settings?.name || dictionary.meta.fallbackName
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  // The pages behind the menu, in its order: which way each one slides.
  const pages = items.flatMap((item) => sectionPageHref(locale, item.href) ?? [])

  return (
    <header className="site-header p-2 z-50" data-scrolled="false">
      <HeaderScrollWatcher />
      <RouteScrollManager />
      <NavScrollSpy />
      <HashScrollHandler />
      <TransitionClicks />
      <Container className="site-header-inner">
        {/* The label starts with the visible initials, or a voice-control
            user saying what they see ("click ZG") can't reach the link
            (WCAG 2.5.3, axe's label-content-name-mismatch). The name follows
            for screen readers: "ZG, Zolan Givre". */}
        <LogoLink ariaLabel={`${initials}, ${name}`} className="site-logo" href={`/${locale}`}>
          <span className="site-logo-initials">{initials}</span>
        </LogoLink>
        <MobileNavToggle
          closeLabel={dictionary.nav.closeMenuLabel}
          openLabel={dictionary.nav.openMenuLabel}
        >
          <nav aria-label={dictionary.nav.primaryLabel} className="site-nav">
            {items.map((item) => {
              const href = resolveNavHref(locale, item.href)
              const pageHref = sectionPageHref(locale, item.href)
              const key = item.id ?? item.href

              return pageHref ? (
                <SectionPageLink
                  homeHref={`/${locale}`}
                  key={key}
                  pageHref={pageHref}
                  pages={pages}
                  sectionHref={href}
                >
                  {item.label}
                </SectionPageLink>
              ) : (
                <Link href={href} key={key}>
                  {item.label}
                  <LinkPending />
                </Link>
              )
            })}
            <NavIndicator />
          </nav>
          <div className="site-header-controls">
            <LanguageSwitcher dictionary={dictionary} locale={locale} />
            <ThemeToggle dictionary={dictionary} />
          </div>
        </MobileNavToggle>
      </Container>
      <div aria-hidden="true" className="route-progress" />
    </header>
  )
}
