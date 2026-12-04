/// <reference types="node" />
// @vitest-environment node
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'

function isolatedReadiness(value: unknown) {
  const root = mkdtempSync(join(tmpdir(), 'fast-ui-release-'))
  onTestFinished(() => {
    for (const file of [output, script, join(root, '.github/release-readiness.json')]) {
      try {
        unlinkSync(file)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
    }
    for (const directory of [join(root, '.github'), join(root, 'scripts'), root])
      rmdirSync(directory)
  })
  mkdirSync(join(root, 'scripts'))
  mkdirSync(join(root, '.github'))
  const script = join(root, 'scripts/check-release-readiness.mjs')
  const output = join(root, 'output.txt')
  copyFileSync(new URL('../scripts/check-release-readiness.mjs', import.meta.url), script)
  writeFileSync(join(root, '.github/release-readiness.json'), JSON.stringify(value))
  return {
    run: () =>
      execFileSync(process.execPath, [script], {
        env: { ...process.env, GITHUB_OUTPUT: output },
        stdio: 'pipe',
        encoding: 'utf8',
      }),
    output: () => readFileSync(output, 'utf8'),
  }
}

describe('Pages release gate', () => {
  it('keeps verification successful but disables publication while an audit blocker remains', () => {
    const gate = isolatedReadiness({ ready: false, blockingFindings: ['AUD-01'] })
    expect(gate.run()).toContain('blocked (AUD-01)')
    expect(gate.output()).toBe('ready=false\ndemo_allowed=false\n')
  })
  it('allows publication only after a reviewed clear readiness record', () => {
    const gate = isolatedReadiness({ ready: true, blockingFindings: [] })
    expect(gate.run()).toContain('ready (no recorded blocking findings)')
    expect(gate.output()).toBe('ready=true\ndemo_allowed=true\n')
  })
  it('allows an explicit manual demo without claiming final readiness when no blockers remain', () => {
    const gate = isolatedReadiness({ ready: false, blockingFindings: [] })
    expect(gate.run()).toContain('review pending')
    expect(gate.output()).toBe('ready=false\ndemo_allowed=true\n')
  })
  it.each([
    { ready: true, blockingFindings: ['AUD-01'] },
    { ready: 'true', blockingFindings: [] },
    { ready: true },
    { ready: true, blockingFindings: [''] },
  ])('fails closed for inconsistent or malformed readiness: %j', (readiness) => {
    expect(isolatedReadiness(readiness).run).toThrow()
  })
})
