export interface MetricStatistics {
  median: number | null
  min: number | null
  max: number | null
  count: number
}

export function statistics(values: readonly (number | null)[]): MetricStatistics {
  const sorted = values
    .filter((value): value is number => value !== null && Number.isFinite(value))
    .sort((a, b) => a - b)
  const count = sorted.length
  if (!count) return { median: null, min: null, max: null, count: 0 }

  const middle = Math.floor(count / 2)
  return {
    median: count % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2,
    min: sorted[0]!,
    max: sorted[count - 1]!,
    count,
  }
}

export function relativeComparison(baseline: number | null, optimized: number | null) {
  return {
    reduction:
      baseline === null || optimized === null || baseline === 0
        ? null
        : ((baseline - optimized) / baseline) * 100,
    speedup:
      baseline === null || optimized === null || baseline === 0 || optimized === 0
        ? null
        : baseline / optimized,
  }
}
