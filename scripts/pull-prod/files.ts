import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

/** One file of the bucket: where it is there, and which upload folder it goes to. */
export type RemoteFile = {
  /** Its folder in the bucket, '' at the root. */
  folder: string
  name: string
  size: number | null
  target: 'media' | 'videos'
}

/** Every file of the copied content, as JSON: the uploads and their smaller copies. */
export const FILES_QUERY = `
  select coalesce(json_agg(f), '[]') from (
    select 'media' as target, coalesce(_objectkey, '') as folder, v.name, v.size::float as size
      from media, lateral (values (filename, filesize),
        (sizes_w480_filename, sizes_w480_filesize),
        (sizes_w960_filename, sizes_w960_filesize),
        (sizes_w1440_filename, sizes_w1440_filesize)) as v(name, size)
      where v.name is not null
    union
    select 'videos', concat_ws('/', nullif(prefix, ''), nullif(_objectkey, '')), filename, filesize::float
      from videos where filename is not null
  ) f`

const PARALLEL = 8

/**
 * Brings the files next to the copied content, from the public domain of the
 * bucket: with a local database Payload serves uploads from the disk, whatever
 * address the row holds. Those already there are kept, so only the first copy
 * is long. A local file of the same name but another content is moved to
 * `before-pull/` rather than overwritten.
 */
export async function pullFiles(files: RemoteFile[], publicUrl: string, uploadsDir: string) {
  const base = publicUrl.replace(/\/+$/, '')
  const queue = [...files]
  const missing: string[] = []
  let downloaded = 0

  const pullOne = async ({ folder, name, size, target }: RemoteFile) => {
    // The names come from a database: none may lead out of the upload folder.
    if (path.basename(name) !== name || name.startsWith('.')) throw new Error('unexpected name')

    const directory = path.join(uploadsDir, target)
    const destination = path.join(directory, name)
    const present = await stat(destination).catch(() => null)

    if (present && present.size === size) return

    const key = [...folder.split('/').filter(Boolean), name].map(encodeURIComponent).join('/')
    const response = await fetch(`${base}/${key}`)

    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const body = Buffer.from(await response.arrayBuffer())

    if (present) {
      if (body.equals(await readFile(destination))) return

      await mkdir(path.join(directory, 'before-pull'), { recursive: true })
      await rename(destination, path.join(directory, 'before-pull', name))
    }

    // Written aside, then renamed: an interrupted copy never leaves half a file.
    await mkdir(directory, { recursive: true })
    await writeFile(`${destination}.part`, body)
    await rename(`${destination}.part`, destination)
    downloaded++
  }

  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let file = queue.pop(); file; file = queue.pop()) {
        try {
          await pullOne(file)
        } catch (error) {
          missing.push(`${file.name} (${(error as Error).message})`)
        }
      }
    }),
  )

  return { downloaded, missing }
}
