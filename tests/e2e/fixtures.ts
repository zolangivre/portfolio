/**
 * The content tests/e2e/prepare.ts seeds, shared with the specs so assertions
 * name the same values the database holds.
 */

export const editor = { email: 'e2e-editor@test.local', password: 'e2e-editor-password' }

export const hero = { en: 'E2E hero title', fr: 'Titre hero E2E' }

/** Seeded in settings so the home title differs per locale (the field default is the same in both). */
export const profession = { en: 'E2E software engineer', fr: 'Ingénieur logiciel E2E' }

/** Seeded in settings as the SEO description, which also describes the Person (JSON-LD, llms.txt). */
export const siteDescription = {
  en: 'E2E: a developer who ships.',
  fr: 'E2E : un développeur qui livre.',
}

/** Seeded in settings so the contact section shows its copy-email button. */
export const contactEmail = 'e2e-contact@test.local'

export const contactSuccess = {
  en: 'E2E: message received.',
  fr: 'E2E : message bien reçu.',
}

/** Header links, in order. Section anchors resolve to the homepage. */
export const navigation = [
  { en: 'Projects', fr: 'Projets', href: '#projects' },
  { en: 'Contact', fr: 'Contact', href: '#contact' },
] as const

export const technologies = [{ name: 'React' }, { name: 'Payload' }, { name: 'Docker' }] as const

type TechnologyName = (typeof technologies)[number]['name']

/** Public projects, in the order the site lists them (drag-and-drop order; the seed creates them last-first because new documents go on top). */
export const projects: readonly {
  /** The page's own colour (a palette key); the others keep the site's. */
  accentColor?: string
  en: string
  fr: string
  slug: string
  technologies: readonly TechnologyName[]
}[] = [
  {
    accentColor: 'crimson',
    en: 'Alpha project',
    fr: 'Projet Alpha',
    slug: 'e2e-alpha',
    technologies: ['React', 'Payload'],
  },
  { en: 'Beta project', fr: 'Projet Beta', slug: 'e2e-beta', technologies: ['Payload'] },
  { en: 'Gamma project', fr: 'Projet Gamma', slug: 'e2e-gamma', technologies: ['Docker'] },
]

/**
 * Alt text of the seeded uploads (see prepare.ts, which draws the images). The
 * specs find them by it, except the hero photo, decorative on the page.
 *
 * - `photo`: settings, so the hero's;
 * - `mockup`, `galleryFirst`, `gallerySecond`, `clip`: the first project;
 * - `clip` again: the second project's mockup;
 * - `poster`: the clip's;
 * - `cover`: the first journal entry.
 */
export const media = {
  photo: 'E2E portrait',
  mockup: 'E2E mockup',
  cover: 'E2E cover',
  galleryFirst: 'E2E gallery one',
  gallerySecond: 'E2E gallery two',
  clip: 'E2E clip',
  poster: 'E2E poster',
} as const

/**
 * The uploads that also have an English alt text, which `/en` shows instead of
 * the French one above. The others have none: `/en` falls back to the French.
 */
export const mediaEn = {
  cover: 'E2E English journal picture',
  gallerySecond: 'E2E English second shot',
  clip: 'E2E English recording',
} as const

export const privateProject = { en: 'Hidden project', fr: 'Projet caché', slug: 'e2e-hidden' }

/**
 * Public journal entries. `categoryName` is the French name of a category the
 * migrations seed, as the filter shows it.
 */
export const journalEntries = [
  {
    /** The page's own colour (a palette key); the others keep the site's. */
    accentColor: 'blue',
    categoryName: 'Sport',
    en: 'First memory',
    fr: 'Premier souvenir',
    slug: 'e2e-first-memory',
  },
  {
    accentColor: undefined,
    categoryName: 'Voyage',
    en: 'Second memory',
    fr: 'Second souvenir',
    slug: 'e2e-second-memory',
  },
] as const

/**
 * Opens the body of every seeded journal entry, and appears nowhere else: not
 * in a title nor a short description, so finding it in a page means the body
 * was sent with it.
 */
export const journalBodyMarker = 'E2E-JOURNAL-BODY'

export const privateJournalEntry = {
  accentColor: undefined,
  categoryName: 'Sport',
  en: 'Private memory',
  fr: 'Souvenir privé',
  slug: 'e2e-private-memory',
}
