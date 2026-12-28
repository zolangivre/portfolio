'use client'

import { useLinkStatus } from 'next/link'

/**
 * Goes inside a <Link>: says its page is on its way. Nothing to see by itself.
 * NavIndicator moves the header's underline to the link at once, and a wait
 * long enough to notice shows the bar at the top (.route-progress, styles.css).
 */
export function LinkPending() {
  const { pending } = useLinkStatus()

  return <span aria-hidden="true" className="link-pending" data-pending={pending || undefined} />
}
