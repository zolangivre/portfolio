import { unstable_cache } from 'next/cache'
import { cache } from 'react'

import type { Project } from '@/payload-types'

import { cacheTags, FALLBACK_REVALIDATE } from '../cache'
import { defaultLocale, type Locale } from '../locale'
import { getPayloadClient } from '../payload'
import { isPreview } from '../preview'
import { retryRead } from '../retryRead'

// Both the homepage section and the /projects archive render the full list,
// so this ceiling is the real cap on how many projects the site can show.
const DEFAULT_LIMIT = 100

// depth: 2 inlines the technologies (and their logos), the category, the
// cover images and the mockup media — images or videos — into the returned
// doc, so an edit on any of those has to bust this entry too — not just an
// edit on the project itself.
const PROJECT_TAGS = [
  cacheTags.projects,
  cacheTags.technologies,
  cacheTags.categories,
  cacheTags.media,
  cacheTags.videos,
]

const fetchAllProjects = unstable_cache(
  async (locale: Locale, draft: boolean): Promise<Project[]> => {
    const payload = await getPayloadClient()

    const projects = await payload.find({
      collection: 'projects',
      draft,
      depth: 2,
      limit: DEFAULT_LIMIT,
      locale,
      sort: '_order',
      where: {
        ...(draft ? {} : { _status: { equals: 'published' as const } }),
      },
    })

    return projects.docs
  },
  ['projects:all'],
  { revalidate: FALLBACK_REVALIDATE, tags: PROJECT_TAGS },
)

/**
 * The slugs a visitor can open, in one cache entry. A page asked for an
 * unknown slug checks this list before looking the slug up on its own: that
 * lookup is cached per slug, and the slugs come from whoever asks, so each
 * one a bot tried left one more entry.
 */
const fetchPublishedProjectSlugs = unstable_cache(
  async (): Promise<string[]> => {
    const payload = await getPayloadClient()

    const { docs } = await payload.find({
      collection: 'projects',
      depth: 0,
      pagination: false,
      select: { slug: true },
      where: { _status: { equals: 'published' as const } },
    })

    return docs.map((doc) => doc.slug)
  },
  ['projects:slugs'],
  { revalidate: FALLBACK_REVALIDATE, tags: [cacheTags.projects] },
)

const fetchProject = unstable_cache(
  async (slug: string, locale: Locale, draft: boolean): Promise<Project | null> => {
    const payload = await getPayloadClient()

    const projects = await payload.find({
      collection: 'projects',
      draft,
      depth: 2,
      limit: 1,
      locale,
      where: {
        slug: { equals: slug },
        ...(draft ? {} : { _status: { equals: 'published' as const } }),
      },
    })

    return projects.docs[0] ?? null
  },
  ['projects:one'],
  { revalidate: FALLBACK_REVALIDATE, tags: PROJECT_TAGS },
)

// `cache()` dedupes within one render, `unstable_cache` caches across requests
// and carries the tags. The try/catch stays outside the cached function on
// purpose: a transient database error must not get stored as an empty result
// and served for a day.
export const getAllProjects = cache(async (locale: Locale = defaultLocale): Promise<Project[]> => {
  try {
    return await retryRead(fetchAllProjects, locale, await isPreview())
  } catch (error) {
    console.error('Failed to load projects from Payload.', error)

    return []
  }
})

export const getProject = cache(
  async (slug: string, locale: Locale = defaultLocale): Promise<Project | null> => {
    try {
      const draft = await isPreview()

      // Drafts aren't in the list: the preview looks every slug up.
      if (!draft && !(await retryRead(fetchPublishedProjectSlugs)).includes(slug)) return null

      return await retryRead(fetchProject, slug, locale, draft)
    } catch (error) {
      console.error('Failed to load project from Payload.', error)

      return null
    }
  },
)
