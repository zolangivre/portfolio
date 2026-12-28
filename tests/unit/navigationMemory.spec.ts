import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * What the tab remembers of the visit. The module holds state: each test gets
 * a fresh one, as a full load does.
 */
let memory: typeof import('@/lib/navigationMemory')

beforeEach(async () => {
  vi.resetModules()
  memory = await import('@/lib/navigationMemory')
})

/** Follows links from page to page. */
const visit = (first: string, ...next: string[]) => {
  memory.startAt(first)
  next.forEach((path) => memory.arrive(path))
}

const goBackTo = (path: string) => {
  memory.noteHistoryMove(path)

  return memory.arrive(path)
}

describe('originOf', () => {
  it('is the list for a page opened directly', () => {
    expect(memory.originOf('/fr/projects/alpha')).toBe('list')
    visit('/fr/projects/alpha')
    expect(memory.originOf('/fr/projects/alpha')).toBe('list')
  })

  it.each([
    ['/fr', 'home'],
    ['/en', 'home'],
    ['/fr/projects', 'list'],
    ['/fr/journal/trip', 'list'],
  ])('of a project opened from %s is %s, before and after it shows', (from, origin) => {
    visit(from)
    expect(memory.originOf('/fr/projects/alpha')).toBe(origin)

    memory.arrive('/fr/projects/alpha')
    expect(memory.originOf('/fr/projects/alpha')).toBe(origin)
  })

  it('follows previous / next', () => {
    visit('/fr', '/fr/projects/alpha', '/fr/projects/beta')
    expect(memory.originOf('/fr/projects/beta')).toBe('home')

    visit('/fr/projects/gamma', '/fr/projects/beta')
    expect(memory.originOf('/fr/projects/beta')).toBe('list')
  })

  it('is the latest one for a page opened twice', () => {
    visit('/fr', '/fr/projects/alpha', '/fr/projects')

    expect(memory.originOf('/fr/projects/alpha')).toBe('list')
  })

  it('stays what it was when the browser goes back to the page', () => {
    visit('/fr/projects', '/fr/projects/alpha', '/fr')
    memory.noteHistoryMove('/fr/projects/alpha')
    expect(memory.originOf('/fr/projects/alpha')).toBe('list')

    memory.arrive('/fr/projects/alpha')
    expect(memory.originOf('/fr/projects/alpha')).toBe('list')
  })
})

describe('arrive', () => {
  it('gives no position on a link, even to a page seen before', () => {
    visit('/fr/journal')
    memory.savePosition(400)
    memory.arrive('/fr')

    expect(memory.arrive('/fr/journal')).toStrictEqual({ kind: 'link' })
  })

  it('gives the position back to the browser’s back', () => {
    visit('/fr')
    memory.savePosition(1200)
    memory.arrive('/fr/journal')

    expect(goBackTo('/fr')).toStrictEqual({ kind: 'history', position: 1200 })
  })

  it('gives the position and the card back to a back link', () => {
    visit('/fr')
    memory.savePosition(1200)
    memory.arrive('/fr/projects/alpha')
    memory.requestReturn('/fr', 'project-alpha')

    expect(memory.arrive('/fr')).toStrictEqual({
      cardId: 'project-alpha',
      kind: 'return',
      position: 1200,
    })
  })

  it('has no position for a page the tab has not seen', () => {
    visit('/fr/projects/alpha')
    memory.requestReturn('/fr/projects')

    expect(memory.arrive('/fr/projects').position).toBeUndefined()
  })

  // Back from /fr#contact to /fr: the page doesn't change, and the next link
  // followed used to open where that page had been left.
  it('does not take a link for a history move after one within the page', () => {
    visit('/fr/journal')
    memory.savePosition(400)
    memory.arrive('/fr')
    memory.noteHistoryMove('/fr')

    expect(memory.isReturning()).toBe(false)
    expect(memory.arrive('/fr/journal')).toStrictEqual({ kind: 'link' })
  })

  it('forgets a back link the visitor gave up for another one', () => {
    visit('/fr', '/fr/projects/alpha')
    memory.requestReturn('/fr')

    expect(memory.arrive('/fr/journal')).toStrictEqual({ kind: 'link' })
    expect(memory.isReturning()).toBe(false)
  })

  it('saves nothing before the first page is known', () => {
    memory.savePosition(300)
    visit('/fr', '/fr/journal')

    expect(goBackTo('/fr').position).toBeUndefined()
  })
})

describe('returningFilter', () => {
  beforeEach(() => {
    visit('/fr/journal')
    memory.saveFilter('/fr/journal', 3)
    memory.arrive('/fr/journal/trip')
  })

  it('is kept for the back link', () => {
    memory.requestReturn('/fr/journal')
    expect(memory.returningFilter('/fr/journal')).toBe(3)
  })

  it('is kept for the browser’s back', () => {
    memory.noteHistoryMove('/fr/journal')
    expect(memory.returningFilter('/fr/journal')).toBe(3)
  })

  it('starts again from all when a link opens the list', () => {
    expect(memory.returningFilter('/fr/journal')).toBeNull()
  })

  it('is empty for a list never filtered', () => {
    memory.noteHistoryMove('/fr/projects')
    expect(memory.returningFilter('/fr/projects')).toBeNull()
  })
})
