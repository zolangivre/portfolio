import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

/**
 * The hooks that follow what Claude writes (.claude/hooks), run for real in a
 * throwaway repository. `pnpm` is a stand-in that only notes its arguments.
 */
let root: string
let repo: string
let env: NodeJS.ProcessEnv

const git = (...args: string[]) =>
  execFileSync('git', args, { cwd: repo, env, encoding: 'utf8' }).trim()

const write = (path: string, text: string) => {
  mkdirSync(dirname(join(repo, path)), { recursive: true })
  writeFileSync(join(repo, path), text)
}

const commit = (message: string) => {
  git('add', '-A')
  git('commit', '-qm', message)
}

const hook = (name: string, args: string[], input: object = {}) =>
  spawnSync(join(repo, '.claude/hooks', name), args, {
    cwd: repo,
    env,
    input: JSON.stringify({ session_id: 'test', ...input }),
    encoding: 'utf8',
  })

/** A Bash call: the hook before it, what it does, the hook after it. */
const bash = (action: () => void) => {
  hook('bash-edits.sh', ['mark'], { tool_use_id: 'call' })
  action()
  return hook('bash-edits.sh', ['sync'], { tool_use_id: 'call' })
}

const pnpmCalls = (command = '') =>
  (existsSync(join(root, 'pnpm.log')) ? readFileSync(join(root, 'pnpm.log'), 'utf8') : '')
    .split('\n')
    .filter((call) => call && call.startsWith(command))

/** What the end of the turn tests: the arguments of `vitest related`. */
const relatedTests = () => {
  hook('turn-checks.sh', ['stop'])
  return pnpmCalls('exec vitest related').join('\n')
}

const component = 'src/components/ui/Card.tsx'
const page = 'src/app/(frontend)/[locale]/page.tsx'
const migration = 'src/migrations/20260101_000000_initial.ts'

beforeEach(() => {
  // The physical path: macOS's temporary folder is behind a symlink.
  root = realpathSync(mkdtempSync(join(tmpdir(), 'claude-hooks-')))
  repo = join(root, 'repo')
  mkdirSync(join(root, 'bin'))
  writeFileSync(join(root, 'bin/pnpm'), `#!/bin/sh\necho "$@" >>"${root}/pnpm.log"\n`, {
    mode: 0o755,
  })
  cpSync(join(process.cwd(), '.claude/hooks'), join(repo, '.claude/hooks'), { recursive: true })
  // Built from scratch: CI's own GITHUB_ACTIONS would turn the hooks off.
  env = {
    PATH: `${join(root, 'bin')}:${process.env.PATH}`,
    HOME: root,
    TMPDIR: root,
    CLAUDE_PROJECT_DIR: repo,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.com',
  } as unknown as NodeJS.ProcessEnv
  git('init', '-q', '-b', 'staging')
  write('.gitignore', '.env\n.env*.local\n/plans\n')
  write('.env.test', 'DATABASE_URL=test\n')
  write(component, 'export const Card = () => null\n')
  write(migration, 'export const up = 1\n')
  write('package.json', '{ "version": "1.0.0", "scripts": {} }\n')
  write('CHANGELOG.md', '# Changelog\n')
  commit('start')
  git('update-ref', 'refs/remotes/origin/staging', 'HEAD')
  git('switch', '-q', '-c', 'feat/test')
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('files written through Bash', () => {
  it('are linted and formatted in one go, new or modified, then tested', () => {
    const { status } = bash(() => {
      write(component, 'export const Card = () => <p>Hello</p>\n')
      write(page, 'export default function Page() {}\n')
    })
    expect(status).toBe(0)
    for (const tool of ['exec eslint', 'exec prettier']) {
      const calls = pnpmCalls(tool)
      expect(calls).toHaveLength(1)
      expect(calls[0]).toContain(component)
      expect(calls[0]).toContain(page)
    }
    const tested = relatedTests()
    expect(tested).toContain(component)
    expect(tested).toContain(page)
  })

  it('count when the same command commits them', () => {
    bash(() => {
      write(component, 'export const Card = () => <p>Hello</p>\n')
      commit('feat: card')
    })
    expect(pnpmCalls('exec prettier')[0]).toContain(component)
    expect(relatedTests()).toContain(component)
  })

  it('do not count when the command wrote nothing, even with work in progress', () => {
    write(component, 'export const Card = () => <p>Before</p>\n')
    const past = new Date(Date.now() - 60_000)
    utimesSync(join(repo, component), past, past)
    bash(() => {})
    expect(relatedTests()).toBe('')
    expect(pnpmCalls()).toEqual([])
  })

  it('do not count when they come from staging', () => {
    git('switch', '-q', '-c', 'other')
    write(component, 'export const Card = () => <p>Elsewhere</p>\n')
    commit('feat: elsewhere')
    git('update-ref', 'refs/remotes/origin/staging', 'HEAD')
    git('switch', '-q', 'feat/test')
    bash(() => git('merge', '-q', '--ff-only', 'origin/staging'))
    expect(pnpmCalls()).toEqual([])
  })

  it('regenerate the types when a collection changes', () => {
    bash(() => write('src/collections/Projects.ts', 'export const Projects = {}\n'))
    expect(pnpmCalls('generate:types')).toHaveLength(1)
  })

  it('are left as the tool wrote them when they are generated', () => {
    const { status } = bash(() => {
      write('pnpm-lock.yaml', "lockfileVersion: '9.0'\n")
      write('src/payload-types.ts', 'export interface Config {}\n')
      write('src/app/(payload)/admin/importMap.js', 'export const importMap = {}\n')
    })
    expect(status).toBe(0)
    expect(pnpmCalls()).toEqual([])
  })

  it('are not touched in GitHub Actions, where the agents hold write tokens', () => {
    env.GITHUB_ACTIONS = 'true'
    const { status } = bash(() => {
      write(component, 'export const Card = () => <p>Hello</p>\n')
      write('src/collections/Projects.ts', 'export const Projects = {}\n')
      // The hooks it calls have their own guard: this one shows it is off itself.
      write('.env', 'SECRET=1\n')
    })
    expect(status).toBe(0)
    expect(relatedTests()).toBe('')
    expect(pnpmCalls()).toEqual([])
  })
})

describe('protected files written through Bash', () => {
  it.each([
    ['.env', 'SECRET=1\n', '.env a été modifié'],
    ['.env.production.local', 'SECRET=1\n', '.env.production.local a été modifié'],
    ['.env.test', 'DATABASE_URL=other\n', '.env.test a été modifié'],
    ['CHANGELOG.md', '# Changelog\n\n## 9.9.9\n', 'CHANGELOG.md est géré par release-please'],
    ['package.json', '{ "version": "9.9.9", "scripts": {} }\n', 'remets 1.0.0'],
  ])('%s is reported', (path, text, message) => {
    const { status, stderr } = bash(() => write(path, text))
    expect(status).toBe(2)
    expect(stderr).toContain(message)
  })

  it('stay quiet for .env.example, the rest of package.json and a checked out .env.test', () => {
    git('switch', '-q', '-c', 'other')
    write('.env.test', 'DATABASE_URL=elsewhere\n')
    // Committed well before the command, not by it.
    env.GIT_COMMITTER_DATE = '2026-01-01T00:00:00Z'
    commit('test: other database')
    git('switch', '-q', 'feat/test')
    const { status, stderr } = bash(() => {
      git('switch', '-q', 'other')
      write('.env.example', 'SECRET=\n')
      write('package.json', '{ "version": "1.0.0", "scripts": { "dev": "next dev" } }\n')
    })
    expect(stderr).toBe('')
    expect(status).toBe(0)
  })
})

describe('protect-files', () => {
  const edit = (path: string) =>
    hook('protect-files.sh', [], { tool_input: { file_path: join(repo, path), new_string: 'x' } })

  it('lets a migration that is not committed yet be completed, by Edit or through Bash', () => {
    const fresh = 'src/migrations/20270101_000000_new.ts'
    expect(bash(() => write(fresh, 'export const up = 1\n')).status).toBe(0)
    const { status, stdout } = edit(fresh)
    expect(status).toBe(0)
    expect(stdout).toBe('')
    expect(bash(() => write(fresh, 'export const up = 2\n')).status).toBe(0)
  })

  it('still refuses the secrets and the generated files', () => {
    for (const path of ['.env', 'pnpm-lock.yaml', 'src/payload-types.ts', 'CHANGELOG.md']) {
      expect(edit(path).stdout).toContain('"deny"')
    }
  })
})
