import { unstable_cache } from 'next/cache'
import { cache } from 'react'

import type { Education } from '@/payload-types'

import { cacheTags, FALLBACK_REVALIDATE } from '../cache'
import { defaultLocale, type Locale } from '../locale'
import { getPayloadClient } from '../payload'
import { isPreview } from '../preview'
import { retryRead } from '../retryRead'

const fetchEducation = unstable_cache(
  async (locale: Locale, draft: boolean): Promise<Education[]> => {
    const payload = await getPayloadClient()

    const education = await payload.find({
      collection: 'education',
      draft,
      depth: 2,
      limit: 50,
      locale,
      sort: '_order',
      where: draft ? {} : { _status: { equals: 'published' } },
    })

    return education.docs
  },
  ['education:all'],
  {
    revalidate: FALLBACK_REVALIDATE,
    // depth: 2 inlines the school and its logo.
    tags: [cacheTags.education, cacheTags.schools, cacheTags.media],
  },
)

export const getEducation = cache(async (locale: Locale = defaultLocale): Promise<Education[]> => {
  try {
    return await retryRead(fetchEducation, locale, await isPreview())
  } catch (error) {
    console.error('Failed to load education from Payload.', error)

    return []
  }
})
