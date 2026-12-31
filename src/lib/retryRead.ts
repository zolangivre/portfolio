import { unstable_rethrow } from 'next/navigation'

/** How long a failed read waits before its second and last attempt. */
export const RETRY_DELAY_MS = 300

/**
 * Runs a database read, and once more if it fails. A page rendered while the
 * database blinks would otherwise be cached without its content for up to a
 * day (FALLBACK_REVALIDATE): right after a save in the admin, there is no
 * older entry left to serve.
 *
 * Pass it the function `unstable_cache` returns, never use it inside one: a
 * failure must not be cached. The arguments are evaluated once, before the
 * first attempt, so `await isPreview()` among them isn't retried. Next's own
 * errors (dynamic rendering, notFound, redirect) go straight through.
 *
 * Reads only: a write that failed may still have reached the database, and a
 * second attempt could store it twice.
 */
export async function retryRead<Args extends unknown[], Result>(
  read: (...args: Args) => Promise<Result>,
  ...args: Args
): Promise<Result> {
  try {
    return await read(...args)
  } catch (error) {
    unstable_rethrow(error)
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))

    return await read(...args)
  }
}
