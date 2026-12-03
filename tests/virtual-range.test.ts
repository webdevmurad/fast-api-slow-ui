// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { calculateVirtualRange } from '@/utils/virtual-range'

const defaults = { totalItems: 5000, rowHeight: 40, viewportHeight: 320, scrollTop: 0, overscan: 5 }

describe('fixed-height virtual range', () => {
  it('renders the visible rows plus five following rows at the start', () => {
    expect(calculateVirtualRange(defaults)).toEqual({
      totalItems: 5000,
      scrollTop: 0,
      firstVisibleIndex: 0,
      lastVisibleIndex: 8,
      startIndex: 0,
      endIndex: 13,
      totalHeight: 200000,
      topSpacerHeight: 0,
      bottomSpacerHeight: 199480,
    })
  })

  it('includes partially visible rows and overscans on both sides', () => {
    expect(calculateVirtualRange({ ...defaults, scrollTop: 401 })).toMatchObject({
      firstVisibleIndex: 10,
      lastVisibleIndex: 19,
      startIndex: 5,
      endIndex: 24,
      topSpacerHeight: 200,
      bottomSpacerHeight: 199040,
    })
  })

  it('clamps a jump past the end without losing the last order', () => {
    expect(calculateVirtualRange({ ...defaults, scrollTop: 999999 })).toMatchObject({
      scrollTop: 199680,
      firstVisibleIndex: 4992,
      lastVisibleIndex: 5000,
      startIndex: 4987,
      endIndex: 5000,
      topSpacerHeight: 199480,
      bottomSpacerHeight: 0,
    })
  })

  it.each([0, 1, 39, 40, 401, 100000, 199680, 999999, -100])(
    'conserves virtual height at scrollTop %i',
    (scrollTop) => {
      const range = calculateVirtualRange({ ...defaults, scrollTop })
      expect(
        range.topSpacerHeight + (range.endIndex - range.startIndex) * 40 + range.bottomSpacerHeight,
      ).toBe(200000)
      expect(range.startIndex).toBeGreaterThanOrEqual(0)
      expect(range.endIndex).toBeLessThanOrEqual(5000)
      expect(range.startIndex).toBeLessThanOrEqual(range.firstVisibleIndex)
      expect(range.endIndex).toBeGreaterThanOrEqual(range.lastVisibleIndex)
      expect(range.endIndex - range.startIndex).toBeLessThanOrEqual(19)
    },
  )

  it.each([0, 1, 3, 8])('handles %i items within one viewport', (totalItems) => {
    const range = calculateVirtualRange({ ...defaults, totalItems, scrollTop: 500 })
    expect(range.scrollTop).toBe(0)
    expect(range.startIndex).toBe(0)
    expect(range.endIndex).toBe(totalItems)
    expect(range.topSpacerHeight).toBe(0)
    expect(range.bottomSpacerHeight).toBe(0)
  })

  it('renders no records while a container is hidden or has no row area', () => {
    const range = calculateVirtualRange({ ...defaults, viewportHeight: 0 })
    expect(range.startIndex).toBe(0)
    expect(range.endIndex).toBe(0)
    expect(range.bottomSpacerHeight).toBe(200000)
  })

  it('handles a fractional viewport and a last partial row', () => {
    const range = calculateVirtualRange({ ...defaults, viewportHeight: 305, scrollTop: 999999 })
    expect(range.scrollTop).toBe(199695)
    expect(range.endIndex).toBe(5000)
    expect(range.bottomSpacerHeight).toBe(0)
  })

  it('normalizes invalid positions, sizes, and overscan', () => {
    expect(calculateVirtualRange({ ...defaults, scrollTop: NaN, overscan: -2 })).toMatchObject({
      scrollTop: 0,
      startIndex: 0,
      endIndex: 8,
    })
    expect(calculateVirtualRange({ ...defaults, totalItems: -1 })).toMatchObject({
      totalItems: 0,
      startIndex: 0,
      endIndex: 0,
    })
    expect(calculateVirtualRange({ ...defaults, viewportHeight: -1 })).toMatchObject({
      startIndex: 0,
      endIndex: 0,
    })
  })

  it.each([0, -40, NaN, Infinity])('rejects invalid fixed row height %s', (rowHeight) => {
    expect(() => calculateVirtualRange({ ...defaults, rowHeight })).toThrow(RangeError)
  })
})
