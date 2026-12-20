'use client'

import { captureException } from '@sentry/nextjs'
import { useEffect } from 'react'

import { routeErrorCopy } from '@/lib/i18n/routeErrorCopy'

const { en, fr } = routeErrorCopy

/*
 * This page replaces the root layout, so none of the site's CSS, fonts or
 * theme reach it: everything it needs is here, the colours being the site's
 * --bg / --fg / --fg-muted for each colour scheme.
 */
const styles = `
  :root { color-scheme: light dark; }
  body {
    margin: 0;
    min-height: 100vh;
    min-height: 100dvh;
    display: grid;
    place-items: center;
    padding: 1.5rem;
    box-sizing: border-box;
    background: #f4f5f2;
    color: #12151a;
    font-family: system-ui, sans-serif;
    text-align: center;
  }
  main { max-width: 28rem; }
  h1, h2 { margin: 0; font-size: 1.5rem; line-height: 1.3; }
  p { margin: 0.75rem 0 0; color: #4b5563; font-size: 0.95rem; line-height: 1.6; }
  .en { margin-top: 2rem; }
  button {
    margin-top: 2.5rem;
    min-height: 44px;
    padding: 0 1.5rem;
    border: 0;
    border-radius: 9999px;
    background: #12151a;
    color: #f4f5f2;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  button:focus-visible { outline: 2px solid #12151a; outline-offset: 3px; }
  @media (prefers-color-scheme: dark) {
    body { background: #0a0d11; color: #eef1f4; }
    p { color: #9aa4b2; }
    button { background: #eef1f4; color: #0a0d11; }
    button:focus-visible { outline-color: #eef1f4; }
  }
`

/**
 * An error in a root layout, where no error.tsx can catch it. Nothing tells
 * it the page's locale, so it speaks both, French first. The button reloads
 * the page: with the root layout down, re-rendering it client-side rarely
 * gets anywhere.
 */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    captureException(error)
  }, [error])

  return (
    <html lang="fr">
      <head>
        <title>{`${fr.title} · ${en.title}`}</title>
        <meta content="width=device-width, initial-scale=1" name="viewport" />
        <style>{styles}</style>
      </head>
      <body>
        <main>
          <div>
            <h1>{fr.title}</h1>
            <p>{fr.description}</p>
          </div>
          <div className="en" lang="en">
            <h2>{en.title}</h2>
            <p>{en.description}</p>
          </div>
          <button onClick={() => window.location.reload()} type="button">
            {`${fr.retry} · ${en.retry}`}
          </button>
        </main>
      </body>
    </html>
  )
}
