import { afterEach, describe, expect, it, vi } from 'vitest'

import { savesData } from '@/lib/connection'

const withConnection = (connection: unknown) =>
  vi.stubGlobal('navigator', { ...globalThis.navigator, connection })

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('savesData', () => {
  it('is false where the browser exposes no connection (Safari, Firefox)', () => {
    withConnection(undefined)

    expect(savesData()).toBe(false)
  })

  it('is true when the visitor asked to save data', () => {
    withConnection({ effectiveType: '4g', saveData: true })

    expect(savesData()).toBe(true)
  })

  it.each(['slow-2g', '2g', '3g'])('is true on a %s connection', (effectiveType) => {
    withConnection({ effectiveType, saveData: false })

    expect(savesData()).toBe(true)
  })

  it('is false on 4g without Save-Data', () => {
    withConnection({ effectiveType: '4g', saveData: false })

    expect(savesData()).toBe(false)
  })
})
