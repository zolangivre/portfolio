'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { returningFilter, saveFilter } from '@/lib/navigationMemory'

/**
 * The category a list is filtered on, `null` for all of them. Coming back to
 * the list finds it as it was; opening it from a link starts from all.
 */
export function useListFilter() {
  const pathname = usePathname()
  const [categoryId, setCategoryId] = useState(() => returningFilter(pathname))

  useEffect(() => saveFilter(pathname, categoryId), [categoryId, pathname])

  return [categoryId, setCategoryId] as const
}
