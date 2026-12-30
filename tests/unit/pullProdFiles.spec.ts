import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { pullFiles, type RemoteFile } from '../../scripts/pull-prod/files'

const base = 'https://media.example.com/'
const file = (over: Partial<RemoteFile> = {}): RemoteFile => ({
  folder: '',
  name: 'a.webp',
  size: 3,
  target: 'media',
  ...over,
})

let uploads: string
const fetchMock = vi.fn(async (_url: string) => new Response('new'))

beforeEach(async () => {
  uploads = await mkdtemp(path.join(tmpdir(), 'pull-files-'))
  fetchMock.mockClear()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await rm(uploads, { force: true, recursive: true })
})

describe('pullFiles', () => {
  it('puts each file in its upload folder, from its address in the bucket', async () => {
    const files = [
      file({ name: 'é #1.webp' }),
      file({ folder: 'videos/k', name: 'b.mp4', target: 'videos' }),
    ]

    expect(await pullFiles(files, base, uploads)).toEqual({ downloaded: 2, missing: [] })
    expect(fetchMock.mock.calls.map(([url]) => url).sort()).toEqual([
      'https://media.example.com/%C3%A9%20%231.webp',
      'https://media.example.com/videos/k/b.mp4',
    ])
    expect(await readFile(path.join(uploads, 'videos/b.mp4'), 'utf8')).toBe('new')
    expect(await readdir(path.join(uploads, 'media'))).toEqual(['é #1.webp'])
  })

  it('does not download again a file of the same size', async () => {
    await mkdir(path.join(uploads, 'media'))
    await writeFile(path.join(uploads, 'media/a.webp'), 'old')

    expect((await pullFiles([file()], base, uploads)).downloaded).toBe(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('moves a different local file aside instead of overwriting it', async () => {
    await mkdir(path.join(uploads, 'media'))
    await writeFile(path.join(uploads, 'media/a.webp'), 'mine, longer')

    await pullFiles([file()], base, uploads)

    expect(await readFile(path.join(uploads, 'media/a.webp'), 'utf8')).toBe('new')
    expect(await readFile(path.join(uploads, 'media/before-pull/a.webp'), 'utf8')).toBe(
      'mine, longer',
    )
  })

  it('goes on past a file that fails, and names it', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 404 }))

    const result = await pullFiles(
      [file({ name: 'ok.webp' }), file({ name: 'gone.webp' })],
      base,
      uploads,
    )

    expect(result).toEqual({ downloaded: 1, missing: ['gone.webp (HTTP 404)'] })
  })

  it('refuses a name that leads out of the folder', async () => {
    const result = await pullFiles([file({ name: '../../evil.sh' })], base, uploads)

    expect(result.missing).toHaveLength(1)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
