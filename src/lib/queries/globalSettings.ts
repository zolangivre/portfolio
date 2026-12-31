import { unstable_cache } from 'next/cache'
import { cache } from 'react'

import type { Setting } from '@/payload-types'

import { cacheTags, FALLBACK_REVALIDATE } from '../cache'
import { defaultLocale, type Locale } from '../locale'
import { getPayloadClient } from '../payload'
import { isPreview } from '../preview'
import { retryRead } from '../retryRead'

const fetchGlobalSettings = unstable_cache(
  async (locale: Locale, draft: boolean): Promise<Setting> => {
    const payload = await getPayloadClient()

    return await payload.findGlobal({
      draft,
      slug: 'settings',
      locale,
    })
  },
  ['settings'],
  {
    revalidate: FALLBACK_REVALIDATE,
    // The photo, the background photos and the social icons are media uploads.
    tags: [cacheTags.settings, cacheTags.media],
  },
)

export const getGlobalSettings = cache(
  async (locale: Locale = defaultLocale): Promise<Setting | null> => {
    try {
      return await retryRead(fetchGlobalSettings, locale, await isPreview())
    } catch (error) {
      console.error('Failed to load global settings from Payload.', error)

      return null
    }
  },
)
