'use client'

import { createContext, useContext, type ReactNode } from 'react'

import type { Dictionary } from '@/lib/i18n/dictionary'

type RouteCopy = Pick<Dictionary, 'notFound' | 'routeError'>

const RouteCopyContext = createContext<RouteCopy | null>(null)

/**
 * The copy of the error and 404 pages, in the page's locale. `error.tsx` and
 * `not-found.tsx` receive no params, so the layout, which knows the locale,
 * hands them their strings here — only those, not the whole dictionary.
 */
export function RouteCopyProvider({ children, notFound, routeError }: RouteCopy & { children: ReactNode }) {
  return (
    <RouteCopyContext.Provider value={{ notFound, routeError }}>{children}</RouteCopyContext.Provider>
  )
}

export function useRouteCopy(): RouteCopy {
  const copy = useContext(RouteCopyContext)

  if (!copy) {
    throw new Error('useRouteCopy must be used inside RouteCopyProvider (set by the locale layout).')
  }

  return copy
}
