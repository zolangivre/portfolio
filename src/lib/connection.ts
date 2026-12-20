type NetworkInformation = { effectiveType?: string; saveData?: boolean }

/** Connection types too slow to start a video nobody asked for. */
const SLOW_CONNECTIONS = ['slow-2g', '2g', '3g']

/**
 * Whether the visitor asked to save data (`Save-Data`, Lite mode) or is on a
 * slow connection. The videos then wait for a tap instead of starting on
 * their own. Chromium only: elsewhere `navigator.connection` is missing and
 * the answer is no.
 */
export function savesData(): boolean {
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection

  return Boolean(connection?.saveData) || SLOW_CONNECTIONS.includes(connection?.effectiveType ?? '')
}
