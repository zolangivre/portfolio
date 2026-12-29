'use client'

import { captureException } from '@sentry/nextjs'
import { useEffect } from 'react'

import { useRouteCopy } from '@/components/providers/RouteCopyProvider'
import { buttonClassName } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'

type RouteErrorProps = {
  error: Error & { digest?: string }
  reset: () => void
}

export function RouteError({ error, reset }: RouteErrorProps) {
  const copy = useRouteCopy().routeError

  useEffect(() => {
    console.error(error)
    // An error with a digest came from the server, which already reported it
    // (onRequestError in instrumentation.ts); here it has lost its message.
    if (!error.digest) captureException(error)
  }, [error])

  return (
    <section className="content-section flex flex-1 items-center">
      <Container>
        <div className="mx-auto max-w-md text-center">
          <h1>{copy.title}</h1>
          <p className="mt-3 text-sm text-fg-muted">{copy.description}</p>
          <button
            className={buttonClassName('primary', 'mt-8')}
            onClick={reset}
            type="button"
          >
            {copy.retry}
          </button>
        </div>
      </Container>
    </section>
  )
}
