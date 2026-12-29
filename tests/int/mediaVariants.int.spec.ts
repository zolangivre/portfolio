import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import configPromise from '@/payload.config'

/**
 * Plan 012: an image uploaded to `media` comes with w480 / w960 / w1440
 * webp variants (only the ones narrower than the original), and a video can
 * carry a poster image.
 */

vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }))

let payload: Payload
const mediaIds: number[] = []
const videoIds: number[] = []

const png = async (width: number, name: string) => {
  const data = await sharp({
    create: { background: '#336699', channels: 3, height: Math.round(width / 2), width },
  })
    .png()
    .toBuffer()

  return { data, mimetype: 'image/png', name, size: data.length }
}

/** A 0.2s, 16x16 H.264 clip (1.5 KB): Payload validates the container, not just the name. */
const mp4 = Buffer.from(
  'AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAMUbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAAMgAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAj90cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAAMgAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAADIAAAAAAABAAAAAAG3bWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAoAAAACABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABYm1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAASJzdGJsAAAAvnN0c2QAAAAAAAAAAQAAAK5hdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABFExhdmM2My4xLjEwMiBsaWJ4MjY0AAAAAAAAAAAAAAAAGP//AAAANGF2Y0MBZAAK/+EAF2dkAAqs2V7ARAAAAwAEAAADACg8SJZYAQAGaOvjyyLA/fj4AAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAAG+QAAAAAAAAABhzdHRzAAAAAAAAAAEAAAABAAAIAAAAABxzdHNjAAAAAAAAAAEAAAABAAAAAQAAAAEAAAAUc3RzegAAAAAAAALKAAAAAQAAABRzdGNvAAAAAAAAAAEAAANEAAAAYXVkdGEAAABZbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAsaWxzdAAAACSpdG9vAAAAHGRhdGEAAAABAAAAAExhdmY2My4xLjEwMgAAAAhmcmVlAAAC0m1kYXQAAAKtBgX//6ncRem95tlIt5Ys2CDZI+7veDI2NCAtIGNvcmUgMTY1IHIzMjIyIGIzNTYwNWEgLSBILjI2NC9NUEVHLTQgQVZDIGNvZGVjIC0gQ29weWxlZnQgMjAwMy0yMDI1IC0gaHR0cDovL3d3dy52aWRlb2xhbi5vcmcveDI2NC5odG1sIC0gb3B0aW9uczogY2FiYWM9MSByZWY9MyBkZWJsb2NrPTE6MDowIGFuYWx5c2U9MHgzOjB4MTEzIG1lPWhleCBzdWJtZT03IHBzeT0xIHBzeV9yZD0xLjAwOjAuMDAgbWl4ZWRfcmVmPTEgbWVfcmFuZ2U9MTYgY2hyb21hX21lPTEgdHJlbGxpcz0xIDh4OGRjdD0xIGNxbT0wIGRlYWR6b25lPTIxLDExIGZhc3RfcHNraXA9MSBjaHJvbWFfcXBfb2Zmc2V0PS0yIHRocmVhZHM9MSBsb29rYWhlYWRfdGhyZWFkcz0xIHNsaWNlZF90aHJlYWRzPTAgbnI9MCBkZWNpbWF0ZT0xIGludGVybGFjZWQ9MCBibHVyYXlfY29tcGF0PTAgY29uc3RyYWluZWRfaW50cmE9MCBiZnJhbWVzPTMgYl9weXJhbWlkPTIgYl9hZGFwdD0xIGJfYmlhcz0wIGRpcmVjdD0xIHdlaWdodGI9MSBvcGVuX2dvcD0wIHdlaWdodHA9MiBrZXlpbnQ9MjUwIGtleWludF9taW49NSBzY2VuZWN1dD00MCBpbnRyYV9yZWZyZXNoPTAgcmNfbG9va2FoZWFkPTQwIHJjPWNyZiBtYnRyZWU9MSBjcmY9MjMuMCBxY29tcD0wLjYwIHFwbWluPTAgcXBtYXg9NjkgcXBzdGVwPTQgaXBfcmF0aW89MS40MCBhcT0xOjEuMDAAgAAAABVliIQAP//+5nX4FNjyHpLEBiCpw4E=',
  'base64',
)

const upload = async (width: number, name: string) => {
  const doc = await payload.create({
    collection: 'media',
    data: { alt: name },
    file: await png(width, `${name}.png`),
  })

  mediaIds.push(doc.id)

  return doc
}

beforeAll(async () => {
  payload = await getPayload({ config: configPromise })
})

afterAll(async () => {
  for (const id of videoIds) {
    await payload.delete({ collection: 'videos', id, trash: true }).catch(() => undefined)
  }
  for (const id of mediaIds) {
    await payload.delete({ collection: 'media', id, trash: true }).catch(() => undefined)
  }
  await payload?.destroy()
})

describe('media image variants', () => {
  it('generates w480, w960 and w1440 for a wide image, named after the main file', async () => {
    const doc = await upload(2400, 'wide-photo')
    const base = doc.filename!.replace(/\.[^.]+$/, '')

    expect(doc.sizes?.w480?.filename).toBe(`${base}-w480.webp`)
    expect(doc.sizes?.w960?.filename).toBe(`${base}-w960.webp`)
    expect(doc.sizes?.w1440?.filename).toBe(`${base}-w1440.webp`)
  })

  it('stores each variant as webp at its nominal width', async () => {
    const doc = await upload(2400, 'widths-photo')

    expect(doc.sizes?.w480).toMatchObject({ mimeType: 'image/webp', width: 480 })
    expect(doc.sizes?.w960).toMatchObject({ mimeType: 'image/webp', width: 960 })
    expect(doc.sizes?.w1440).toMatchObject({ mimeType: 'image/webp', width: 1440 })
  })

  it('exposes a url for each variant, next to the main file', async () => {
    const doc = await upload(2400, 'urls-photo')

    for (const size of [doc.sizes?.w480, doc.sizes?.w960, doc.sizes?.w1440]) {
      expect(size?.url).toContain(size?.filename)
    }
    expect(doc.url).not.toMatch(/-w\d+\.webp/)
  })

  it('leaves the main file capped at 1920px as before', async () => {
    const doc = await upload(2400, 'main-photo')

    expect(doc.width).toBe(1920)
  })

  it('only makes the variants narrower than the original (600px → w480)', async () => {
    const doc = await upload(600, 'small-photo')

    expect(doc.sizes?.w480?.filename).toMatch(/-w480\.webp$/)
    expect(doc.sizes?.w960?.filename).toBeFalsy()
    expect(doc.sizes?.w1440?.filename).toBeFalsy()
  })

  it('makes no variant for an image narrower than 480px', async () => {
    const doc = await upload(300, 'tiny-photo')

    expect(doc.sizes?.w480?.filename).toBeFalsy()
  })
})

describe('video poster', () => {
  it('accepts an image as the poster of a video', async () => {
    const image = await upload(1000, 'poster-image')
    const data = mp4
    const video = await payload.create({
      collection: 'videos',
      data: { alt: 'Démo', poster: image.id },
      file: { data, mimetype: 'video/mp4', name: 'demo.mp4', size: data.length },
    })

    videoIds.push(video.id)

    const found = await payload.findByID({ collection: 'videos', depth: 1, id: video.id })

    expect(typeof found.poster).toBe('object')
    expect((found.poster as { id: number }).id).toBe(image.id)
  })

  it('still saves a video without a poster', async () => {
    const data = mp4
    const video = await payload.create({
      collection: 'videos',
      data: { alt: 'Sans affiche' },
      file: { data, mimetype: 'video/mp4', name: 'bare.mp4', size: data.length },
    })

    videoIds.push(video.id)

    expect(video.poster ?? null).toBeNull()
  })
})
