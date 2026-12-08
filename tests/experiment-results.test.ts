import { beforeEach, describe, expect, it } from 'vitest'
import { comparableConditions, useExperimentResults } from '@/composables/useExperimentResults'
import { fixtureConditions, fixtureResult } from './helpers/performance-result'

beforeEach(() => useExperimentResults().clearResults())
describe('in-memory result snapshots', () => {
  it('is shared across consumers and independent of mutable run state', () => {
    const result = fixtureResult(),
      conditions = fixtureConditions()
    useExperimentResults().saveManual(result, conditions)
    result.renderedRows = 1
    result.timing.domReady = 999
    conditions.container.width = 20
    const stored = useExperimentResults().latest.value.baseline!
    expect(stored.result.renderedRows).toBe(5000)
    expect(stored.result.timing.domReady).toBe(35)
    expect(stored.conditions.container.width).toBe(800)
    expect('orders' in stored).toBe(false)
  })
  it('keeps only the latest per-strategy successful snapshot and clears both modes explicitly', () => {
    const store = useExperimentResults()
    store.saveManual(fixtureResult(), fixtureConditions())
    store.saveManual(fixtureResult({ runId: 'new' }), fixtureConditions())
    store.saveManual(fixtureResult({ experiment: 'pagination' }), fixtureConditions())
    store.saveBenchmark({
      conditions: fixtureConditions(),
      warmups: 1,
      measuredRuns: 5,
      results: { baseline: [fixtureResult()], pagination: [], virtualization: [] },
    })
    expect(store.latest.value.baseline!.result.runId).toBe('new')
    expect(Object.keys(store.latest.value)).toHaveLength(2)
    store.clearResults()
    expect(store.latest.value).toEqual({})
    expect(store.benchmark.value).toBeNull()
  })
  it('compares known conditions without equating differing timestamps with incompatible environments', () => {
    expect(comparableConditions(fixtureConditions(), fixtureConditions({ timestamp: 2000 }))).toBe(
      true,
    )
    expect(
      comparableConditions(
        fixtureConditions(),
        fixtureConditions({ viewport: { width: 390, height: 900 } }),
      ),
    ).toBe(false)
    expect(
      comparableConditions(
        fixtureConditions(),
        fixtureConditions({ container: { width: 800, height: 400 } }),
      ),
    ).toBe(false)
    expect(
      comparableConditions(
        fixtureConditions(),
        fixtureConditions({ userAgent: 'another browser' }),
      ),
    ).toBe(false)
  })
})
