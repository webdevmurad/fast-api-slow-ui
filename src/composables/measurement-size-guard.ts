import type { MeasurementConditions } from '@/types/benchmark'

type SizeIssue = 'changed' | 'unavailable'

// ResizeObserver reports layout sizes in logical axes. The experiment containers
// are untransformed, horizontal boxes. Allow one fractional CSS layout unit
// when comparing the observer's size with the initial DOMRect.
const precision = 1 / 64
const confirmationTimeout = 1000

export function watchMeasurementSize(
  container: HTMLElement,
  initial: MeasurementConditions['container'],
  onIssue: (issue: SizeIssue) => void,
) {
  let stopped = false
  let checkpoint: ResizeObserver | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let settle: (() => void) | undefined

  function stop() {
    if (stopped) return

    stopped = true
    monitor.disconnect()
    checkpoint?.disconnect()
    clearTimeout(timer)
    settle?.()
  }

  function fail(issue: SizeIssue) {
    if (stopped) return

    stop()
    onIssue(issue)
  }

  function observe(onMatch?: () => void) {
    const observer = new ResizeObserver((entries) => {
      if (stopped) return

      const entry = entries.find((item) => item.target === container)
      if (!entry) return

      const box = entry.borderBoxSize?.[0]
      if (!box || !Number.isFinite(box.inlineSize) || !Number.isFinite(box.blockSize)) {
        fail('unavailable')
      } else if (
        Math.abs(box.inlineSize - initial.width) > precision ||
        Math.abs(box.blockSize - initial.height) > precision
      ) {
        fail('changed')
      } else {
        onMatch?.()
      }
    })

    try {
      observer.observe(container, { box: 'border-box' })
    } catch (error) {
      observer.disconnect()
      throw error
    }

    return observer
  }

  const monitor = observe()

  return {
    stop,

    confirm() {
      if (stopped) return Promise.resolve()

      return new Promise<void>((resolve) => {
        settle = resolve
        timer = setTimeout(() => fail('unavailable'), confirmationTimeout)

        try {
          // A fresh observer requests an initial sample even if the size is
          // unchanged. Keep monitoring until that sample is actually delivered.
          checkpoint = observe(stop)
        } catch {
          fail('unavailable')
        }
      })
    },
  }
}
