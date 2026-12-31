import { unstable_cache } from 'next/cache'
import { cache } from 'react'

import type { About } from '@/payload-types'

import { cacheTags, FALLBACK_REVALIDATE } from '../cache'
import { defaultLocale, type Locale } from '../locale'
import { getPayloadClient } from '../payload'
import { isPreview } from '../preview'
import { retryRead } from '../retryRead'

const fetchAbout = unstable_cache(
  async (locale: Locale, draft: boolean): Promise<About> => {
    const payload = await getPayloadClient()

    return await payload.findGlobal({
      draft,
      slug: 'about',
      locale,
    })
  },
  ['about'],
  { revalidate: FALLBACK_REVALIDATE, tags: [cacheTags.about, cacheTags.media] },
)

export const getAbout = cache(async (locale: Locale = defaultLocale): Promise<About | null> => {
  try {
    return await retryRead(fetchAbout, locale, await isPreview())
  } catch (error) {
    console.error('Failed to load about content from Payload.', error)

    return null
  }
})
