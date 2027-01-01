/**
 * Builds the e2e database from scratch: drops it, runs every migration, then
 * seeds the content in fixtures.ts. Runs as the first step of the Playwright
 * web server command, before `next build` — the build prerenders pages from
 * whatever the database holds, so the seed has to be in place first.
 *
 *   pnpm exec tsx tests/e2e/prepare.ts
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'

import { getPayload, type CollectionSlug } from 'payload'
import sharp, { type OverlayOptions } from 'sharp'

import { textToLexicalParagraphs } from '../../src/lib/richText'
import { assertTestDatabase, loadTestEnv } from '../helpers/testDatabase'
import {
  contactEmail,
  contactSuccess,
  editor,
  hero,
  journalBodyMarker,
  journalEntries,
  media,
  mediaEn,
  navigation,
  privateJournalEntry,
  privateProject,
  profession,
  projects,
  siteDescription,
  technologies,
} from './fixtures'

loadTestEnv('.env.e2e')
assertTestDatabase()

// A variable exported in the shell wins over .env.e2e. With the R2 keys set,
// the uploads below would land in the real bucket; with another UPLOADS_DIR,
// among someone's files.
if (process.env.R2_ACCESS_KEY_ID) {
  throw new Error('R2_ACCESS_KEY_ID is set: the e2e seed would upload to the real bucket.')
}
if (process.env.UPLOADS_DIR !== '.e2e-uploads') {
  throw new Error('UPLOADS_DIR must be .e2e-uploads (.env.e2e): the seed empties that folder.')
}

execFileSync('pnpm', ['exec', 'payload', 'migrate:fresh', '--force-accept-warning'], {
  env: { ...process.env, NODE_OPTIONS: '--no-deprecation' },
  stdio: 'inherit',
})

// The files go with the rows that named them.
rmSync('.e2e-uploads', { force: true, recursive: true })

// Imported only now: the config reads DATABASE_URL when it loads.
const { default: config } = await import('../../src/payload.config')
const payload = await getPayload({ config })

// Nothing to invalidate yet — the site is built after this script.
const context = { disableRevalidate: true }

type Localized = { en: string; fr: string }
type Status = 'draft' | 'published'

/**
 * Creates a doc in French, then fills in its English variant. `localized`
 * returns every localized field for one locale's text: an update in a new
 * locale has to satisfy that locale's required fields on its own.
 *
 * `status` is always passed: with drafts enabled a Local API create that
 * doesn't say otherwise stores a draft, which the site would not show.
 */
async function createLocalized(
  collection: CollectionSlug,
  data: Record<string, unknown>,
  localized: (text: string) => Record<string, unknown>,
  text: Localized,
  status: Status,
) {
  const doc = await payload.create({
    collection,
    context,
    data: { ...data, ...localized(text.fr), _status: status } as never,
    locale: 'fr',
  })

  await payload.update({
    collection,
    context,
    data: { ...localized(text.en), _status: status } as never,
    id: doc.id,
    locale: 'en',
  })

  return doc
}

/**
 * One layer of grain, `step` px coarse. Fine grain is gone once an image is
 * scaled down; the coarse one is what gives the small copies some weight.
 */
async function grain(
  width: number,
  height: number,
  step: number,
  sigma: number,
): Promise<OverlayOptions> {
  const noise = await sharp({
    create: {
      background: '#808080',
      channels: 3,
      height: Math.ceil(height / step),
      noise: { mean: 128, sigma, type: 'gaussian' },
      width: Math.ceil(width / step),
    },
  })
    .png()
    .toBuffer()

  return {
    blend: 'soft-light',
    input: await sharp(noise).resize(width, height, { fit: 'fill' }).png().toBuffer(),
  }
}

/**
 * Uploads an image that weighs what a photo does (about 300 KB for the
 * portrait once Payload has made it a webp), so that Lighthouse measures
 * something: a gradient with grain, drawn here rather than committed.
 */
async function uploadImage(alt: string, width: number, height: number): Promise<number> {
  const gradient = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <linearGradient id="g" x2="1" y2="1"><stop stop-color="#336699"/><stop offset="1" stop-color="#e8b27a"/></linearGradient>
      <rect width="100%" height="100%" fill="url(#g)"/>
    </svg>`,
  )
  const data = await sharp(gradient)
    .composite([await grain(width, height, 1, 9), await grain(width, height, 4, 25)])
    .png()
    .toBuffer()
  const name = `${alt.toLowerCase().replaceAll(' ', '-')}.png`

  const doc = await payload.create({
    collection: 'media',
    context,
    data: { alt },
    file: { data, mimetype: 'image/png', name, size: data.length },
  })

  return doc.id
}

const photo = await uploadImage(media.photo, 1600, 2000)
const mockup = await uploadImage(media.mockup, 1920, 1206)
const cover = await uploadImage(media.cover, 1600, 900)
const galleryFirst = await uploadImage(media.galleryFirst, 1600, 1200)
const gallerySecond = await uploadImage(media.gallerySecond, 1200, 1600)
const poster = await uploadImage(media.poster, 1280, 804)

// Two seconds of ffmpeg's test pattern, in VP8: Playwright's Chromium has no H.264.
const clipFile = readFileSync('tests/e2e/assets/clip.webm')
const { id: clip } = await payload.create({
  collection: 'videos',
  context,
  data: { alt: media.clip, poster },
  file: { data: clipFile, mimetype: 'video/webm', name: 'clip.webm', size: clipFile.length },
})

// A few have their own English text, the others fall back to the French one.
for (const [collection, id, alt] of [
  ['media', cover, mediaEn.cover],
  ['media', gallerySecond, mediaEn.gallerySecond],
  ['videos', clip, mediaEn.clip],
] as const) {
  await payload.update({ collection, context, data: { alt }, id, locale: 'en' })
}

const image = (value: number) => ({ relationTo: 'media' as const, value })
const video = (value: number) => ({ relationTo: 'videos' as const, value })

/** What each project shows, by slug: the others have no media. */
const projectMedia: Record<string, Record<string, unknown>> = {
  [projects[0]!.slug]: {
    gallery: [image(galleryFirst), image(gallerySecond), video(clip)],
    mockupFrame: 'desktop',
    mockupImage: image(mockup),
  },
  [projects[1]!.slug]: { mockupFrame: 'desktop', mockupImage: video(clip) },
}

await payload.create({ collection: 'users', context, data: editor })

for (const locale of ['fr', 'en'] as const) {
  await payload.updateGlobal({
    context,
    data: { _status: 'published', title: hero[locale] },
    locale,
    slug: 'hero',
  })
  await payload.updateGlobal({
    context,
    data: {
      _status: 'published',
      contactEmail,
      photo,
      profession: profession[locale],
      seo: { defaultDescription: siteDescription[locale] },
    },
    locale,
    slug: 'settings',
  })
  await payload.updateGlobal({
    context,
    data: { _status: 'published', successMessage: contactSuccess[locale] },
    locale,
    slug: 'contact',
  })
}

// The items array isn't localized but its labels are: write the rows in
// French, then give the English labels to the same row ids.
const { items } = await payload.updateGlobal({
  context,
  data: {
    _status: 'published',
    items: navigation.map(({ fr, href }) => ({ href, label: fr })),
  },
  locale: 'fr',
  slug: 'navigation',
})
await payload.updateGlobal({
  context,
  data: {
    _status: 'published',
    items: (items ?? []).map((item, index) => ({ ...item, label: navigation[index]!.en })),
  },
  locale: 'en',
  slug: 'navigation',
})

const technologyIds = new Map<string, number>()

for (const technology of technologies) {
  const doc = await payload.create({ collection: 'technologies', context, data: technology })
  technologyIds.set(technology.name, doc.id)
}

const projectFields = (title: string) => ({
  description: textToLexicalParagraphs(`${title} — description.`),
  shortDescription: `${title} — short description.`,
  title,
})

// A new document is prepended to the list, so create them last-first: the
// site then lists the projects in the order of the fixtures.
for (const project of [...projects].reverse()) {
  await createLocalized(
    'projects',
    {
      accentColor: project.accentColor,
      slug: project.slug,
      technologies: project.technologies.map((name) => technologyIds.get(name)!),
      ...projectMedia[project.slug],
    },
    projectFields,
    project,
    'published',
  )
}

await createLocalized(
  'projects',
  {
    slug: privateProject.slug,
  },
  projectFields,
  privateProject,
  'draft',
)

// The journal categories come from the migrations.
const { docs: categories } = await payload.find({
  collection: 'categories',
  limit: 0,
  where: { group: { equals: 'journal' } },
})
const categoryId = (name: string) => categories.find((category) => category.name === name)!.id

const journalFields = (title: string) => ({
  content: textToLexicalParagraphs(`${journalBodyMarker} ${title}.`),
  shortDescription: `${title} — short description.`,
  title,
})

for (const [entry, status] of [
  ...journalEntries.map((entry) => [entry, 'published'] as const),
  [privateJournalEntry, 'draft'] as const,
]) {
  await createLocalized(
    'journal',
    {
      accentColor: entry.accentColor,
      category: categoryId(entry.categoryName),
      coverImage: entry.slug === journalEntries[0].slug ? cover : undefined,
      date: '2026-01-15T00:00:00.000Z',
      slug: entry.slug,
    },
    journalFields,
    entry,
    status,
  )
}

payload.logger.info('E2E database seeded.')

await payload.destroy()
process.exit(0)
