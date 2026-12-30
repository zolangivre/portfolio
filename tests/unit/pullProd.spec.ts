import { describe, expect, it } from 'vitest'

import { planPull } from '../../scripts/pull-prod/plan'

/** What keeps `pnpm pull:prod` from ever writing to production. */

const prod = 'postgres://u:p@ep-x.eu-central-1.aws.neon.tech/neondb?sslmode=require'
const local = 'postgres://postgres:postgres@127.0.0.1:5432/payload-portfolio'

describe('planPull', () => {
  it('reads production and writes to the local database', () => {
    expect(planPull({ DATABASE_URL: local, PROD_DATABASE_URL: prod })).toEqual({
      source: prod,
      target: 'payload-portfolio',
    })
  })

  it('goes around the pooler', () => {
    const pooled = prod.replace('ep-x.', 'ep-x-pooler.')

    expect(planPull({ DATABASE_URL: local, PROD_DATABASE_URL: pooled }).source).toBe(prod)
  })

  it('refuses a target that is not on this machine', () => {
    expect(() => planPull({ DATABASE_URL: prod, PROD_DATABASE_URL: prod })).toThrow(/base locale/)
    expect(() => planPull({ PROD_DATABASE_URL: prod })).toThrow(/base locale/)
  })

  it('refuses the two swapped', () => {
    expect(() => planPull({ DATABASE_URL: prod, PROD_DATABASE_URL: local })).toThrow()
  })

  it('refuses a local source', () => {
    expect(() => planPull({ DATABASE_URL: local, PROD_DATABASE_URL: local })).toThrow(
      /pas la production/,
    )
  })

  it('says which variable is missing', () => {
    expect(() => planPull({ DATABASE_URL: local })).toThrow(/PROD_DATABASE_URL/)
  })

  it('refuses a database name that could carry SQL', () => {
    const odd = 'postgres://u:p@127.0.0.1:5432/a%22;drop'

    expect(() => planPull({ DATABASE_URL: odd, PROD_DATABASE_URL: prod })).toThrow(/inattendu/)
  })
})
