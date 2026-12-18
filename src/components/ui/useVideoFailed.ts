'use client'

import { type RefObject, useEffect, useState } from 'react'

/**
 * Whether a <video>'s file failed to load, for the players' fallback (hide
 * the play button, and the empty frame when there's no poster).
 *
 * `onError` alone misses a failure that happens before hydration: the
 * element is server-rendered, and with `preload="metadata"` the browser can
 * give up on the file before React attaches its handler. So the element's own
 * `error` is read once on mount too.
 */
export function useVideoFailed(ref: RefObject<HTMLVideoElement | null>) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (ref.current?.error) {
      setFailed(true)
    }
  }, [ref])

  return { failed, onError: () => setFailed(true) }
}
