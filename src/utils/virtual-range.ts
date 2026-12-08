export interface VirtualRangeInput {
  totalItems: number
  rowHeight: number
  viewportHeight: number
  scrollTop: number
  overscan: number
}

export function calculateVirtualRange(input: VirtualRangeInput) {
  if (!Number.isFinite(input.rowHeight) || input.rowHeight <= 0) {
    throw new RangeError('Row height must be a positive finite number')
  }

  const totalItems = Number.isFinite(input.totalItems)
    ? Math.max(0, Math.floor(input.totalItems))
    : 0
  const viewportHeight = Number.isFinite(input.viewportHeight)
    ? Math.max(0, input.viewportHeight)
    : 0
  const overscan = Number.isFinite(input.overscan) ? Math.max(0, Math.floor(input.overscan)) : 0

  const totalHeight = totalItems * input.rowHeight
  const maxScrollTop = Math.max(0, totalHeight - viewportHeight)
  const scrollTop = Math.min(
    maxScrollTop,
    Math.max(0, Number.isFinite(input.scrollTop) ? input.scrollTop : 0),
  )

  const firstVisibleIndex = viewportHeight > 0 ? Math.floor(scrollTop / input.rowHeight) : 0
  const lastVisibleIndex =
    viewportHeight > 0
      ? Math.min(totalItems, Math.ceil((scrollTop + viewportHeight) / input.rowHeight))
      : 0

  const startIndex = viewportHeight > 0 ? Math.max(0, firstVisibleIndex - overscan) : 0
  const endIndex = viewportHeight > 0 ? Math.min(totalItems, lastVisibleIndex + overscan) : 0

  return {
    totalItems,
    scrollTop,
    firstVisibleIndex,
    lastVisibleIndex,
    startIndex,
    endIndex,
    totalHeight,
    topSpacerHeight: startIndex * input.rowHeight,
    bottomSpacerHeight: (totalItems - endIndex) * input.rowHeight,
  }
}
