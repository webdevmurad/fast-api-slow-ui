import { describe, expect, it } from 'vitest'
import { relativeComparison, statistics } from '@/utils/statistics'

describe('benchmark statistics', () => {
  it('handles odd samples without mutating input or removing outliers', () => {
    const values = [1000, 2.123456, 0, 3, 1]
    expect(statistics(values)).toEqual({ median: 2.123456, min: 0, max: 1000, count: 5 })
    expect(values).toEqual([1000, 2.123456, 0, 3, 1])
  })
  it('averages the middle two values for even available samples and skips null', () => {
    expect(statistics([8, null, 0, 2, 4])).toEqual({ median: 3, min: 0, max: 8, count: 4 })
  })
  it.each([{ values: [] }, { values: [null, null] }, { values: [NaN, Infinity] }])(
    'reports unavailable for $values',
    ({ values }) => {
      expect(statistics(values)).toEqual({ median: null, min: null, max: null, count: 0 })
    },
  )
  it('retains measured zero', () => {
    expect(statistics([null, 0])).toEqual({ median: 0, min: 0, max: 0, count: 1 })
  })
  it('computes reduction and speedup for the measured operation', () => {
    expect(relativeComparison(100, 25)).toEqual({ reduction: 75, speedup: 4 })
    expect(relativeComparison(100, 200)).toEqual({ reduction: -100, speedup: 0.5 })
  })
  it.each([
    [null, 20],
    [20, null],
    [0, 20],
    [0, 0],
  ])('does not divide unavailable/zero baseline %j %j', (a, b) => {
    expect(relativeComparison(a!, b!)).toEqual({ reduction: null, speedup: null })
  })
  it('allows full reduction to zero without dividing by the optimized value', () => {
    expect(relativeComparison(10, 0)).toEqual({ reduction: 100, speedup: null })
  })
})
