import configPromise from '@payload-config'
import { getPayload } from 'payload'

/**
 * Not wrapped in React's `cache`: it would keep a failed connection for the
 * whole render, and the second attempt of `retryRead` would get that same
 * failure back. `getPayload` already shares one instance per process, and
 * forgets an initialization that failed.
 */
export const getPayloadClient = async () => {
  const config = await configPromise

  return getPayload({ config })
}
