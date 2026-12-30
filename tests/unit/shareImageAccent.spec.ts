import { beforeEach, describe, expect, it, vi } from 'vitest'

import JournalImage from '@/app/(frontend)/[locale]/journal/[slug]/opengraph-image'
import ProjectImage from '@/app/(frontend)/[locale]/projects/[slug]/opengraph-image'
import { renderOgImage } from '@/lib/og'
import { getGlobalSettings, getJournalEntry, getProject } from '@/lib/queries'

/**
 * The colour of the card shared for a project or a journal entry: the page's
 * own when it has one, the site's otherwise. Drawing the card is left to e2e.
 */

vi.mock('@/lib/queries', () => ({
  getGlobalSettings: vi.fn(),
  getJournalEntry: vi.fn(),
  getProject: vi.fn(),
}))

vi.mock('@/lib/og', () => ({
  loadImageForOg: vi.fn(),
  OG_CONTENT_TYPE: 'image/png',
  OG_SIZE: { height: 630, width: 1200 },
  renderOgImage: vi.fn(),
}))

beforeEach(() => {
  vi.mocked(getGlobalSettings).mockResolvedValue({ theme: { primaryColor: 'sky' } } as never)
})

const pages = [
  { Image: ProjectImage, name: 'project', query: getProject },
  { Image: JournalImage, name: 'journal entry', query: getJournalEntry },
]

describe.each(pages)('share image of a $name', ({ Image, query }) => {
  const draw = async (accentColor: string | null | undefined) => {
    vi.mocked(query).mockResolvedValue({
      accentColor,
      date: '2026-01-15T00:00:00.000Z',
      title: 'Titre',
    } as never)

    await Image({ params: Promise.resolve({ locale: 'fr', slug: 'x' }) })

    expect(renderOgImage).toHaveBeenCalledTimes(1)

    return vi.mocked(renderOgImage).mock.calls[0]![0].accentKey
  }

  it('takes the colour of the page', async () => {
    expect(await draw('crimson')).toBe('crimson')
  })

  it.each([null, undefined])('takes the colour of the site when the page has %j', async (empty) => {
    expect(await draw(empty)).toBe('sky')
  })
})
