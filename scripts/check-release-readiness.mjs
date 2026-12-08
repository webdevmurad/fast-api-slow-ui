import { appendFileSync, readFileSync } from 'node:fs'
import { log } from 'node:console'
import process from 'node:process'
import { URL } from 'node:url'

const readiness = JSON.parse(
  readFileSync(new URL('../.github/release-readiness.json', import.meta.url), 'utf8'),
)
if (
  typeof readiness.ready !== 'boolean' ||
  !Array.isArray(readiness.blockingFindings) ||
  !readiness.blockingFindings.every((id) => typeof id === 'string' && id.trim().length > 0) ||
  (readiness.ready && readiness.blockingFindings.length > 0)
) {
  throw new Error('Invalid release readiness: ready=true requires an empty blockingFindings array')
}
const demoAllowed = readiness.blockingFindings.length === 0
const output = `ready=${readiness.ready}\ndemo_allowed=${demoAllowed}\n`
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, output)
log(
  readiness.ready
    ? 'Release readiness: ready (no recorded blocking findings)'
    : `Release readiness: blocked (${readiness.blockingFindings.join(', ') || 'review pending'}). Automatic publication is skipped; an explicitly requested manual demo requires no open blockers.`,
)
