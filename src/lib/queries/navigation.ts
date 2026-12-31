import { unstable_cache } from 'next/cache'
import { cache } from 'react'

import type { Navigation } from '@/payload-types'

import { cacheTags, FALLBACK_REVALIDATE } from '../cache'
import { defaultLocale, type Locale } from '../locale'
import { getPayloadClient } from '../payload'
import { isPreview } from '../preview'
import { retryRead } from '../retryRead'

const fetchNavigation = unstable_cache(
  async (locale: Locale, draft: boolean): Promise<Navigation> => {
    const payload = await getPayloadClient()

    return await payload.findGlobal({
      draft,
      slug: 'navigation',
      locale,
    })
  },
  ['navigation'],
  { revalidate: FALLBACK_REVALIDATE, tags: [cacheTags.navigation] },
)

export const getNavigation = cache(
  async (locale: Locale = defaultLocale): Promise<Navigation | null> => {
    try {
      return await retryRead(fetchNavigation, locale, await isPreview())
    } catch (error) {
      console.error('Failed to load navigation from Payload.', error)

      return null
    }
  },
)
