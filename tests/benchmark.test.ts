import { defineComponent, h } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { benchmarkSchedule, useBenchmark } from '@/composables/useBenchmark'
import { useExperimentResults } from '@/composables/useExperimentResults'
import type { ExperimentHandle } from '@/types/benchmark'
import type { ExperimentType } from '@/types/performance'
import { fixtureConditions, fixtureResult } from './helpers/performance-result'
import { resizeEntry } from './helpers/resize-entry'

vi.mock('@/utils/performance', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/performance')>()),
  estimateRenderOpportunity: vi.fn(async () => null),
}))
class ResizeMock {
  static instances: ResizeMock[] = []
  static autoDeliver = true
  target!: Element
  observe = vi.fn((target: Element) => {
    this.target = target
    if (ResizeMock.autoDeliver) queueMicrotask(() => this.fire())
  })
  disconnect = vi.fn()
  callback: ResizeObserverCallback
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
    ResizeMock.instances.push(this)
  }
  fire() {
    this.callback([resizeEntry(this.target, width, 360)], this as unknown as ResizeObserver)
  }
}
let wrapper: VueWrapper
let session: ReturnType<typeof useBenchmark>
let handle: ExperimentHandle
let pendingSignal: AbortSignal
let width = 800
let executed: ExperimentType[]
let mounted = false
const unmountRunner = vi.fn(async () => {
  mounted = false
})
const mountRunner = vi.fn(async (experiment: ExperimentType, signal: AbortSignal) => {
  expect(mounted).toBe(false)
  mounted = true
  pendingSignal = signal
  handle.run = vi.fn(async () => {
    executed.push(experiment)
    return fixtureResult({ experiment, runId: `run-${executed.length}` })
  })
  return handle
})
function host() {
  wrapper = mount(
    defineComponent({
      setup() {
        session = useBenchmark(mountRunner, unmountRunner)
        return () => h('div')
      },
    }),
  )
}
beforeEach(() => {
  useExperimentResults().clearResults()
  executed = []
  mounted = false
  width = 800
  ResizeMock.instances = []
  ResizeMock.autoDeliver = true
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
  vi.stubGlobal('ResizeObserver', ResizeMock)
  const container = document.createElement('div')
  container.scrollIntoView = vi.fn()
  container.getBoundingClientRect = vi.fn(() => ({ width, height: 360 }) as DOMRect)
  handle = { run: vi.fn(), reset: vi.fn(), getContainer: () => container }
})
afterEach(() => {
  wrapper?.unmount()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('sequential benchmark lifecycle', () => {
  it('discards a changed size first delivered at the post-run checkpoint', async () => {
    ResizeMock.autoDeliver = false
    host()
    const pending = session.run()
    await flushPromises()
    expect(ResizeMock.instances).toHaveLength(2)
    expect(session.completed.value).toBe(0)
    width = 900
    ResizeMock.instances[1]!.fire()
    await pending
    expect(session.state.value).toBe('cancelled')
    expect(session.message.value).toBe('comparison.messages.conditionsChanged')
    expect(useExperimentResults().benchmark.value).toBeNull()
    expect(handle.getContainer()!.getBoundingClientRect).toHaveBeenCalledTimes(1)
  })

  it('uses the exact alternating order for 18 sequential runs and excludes three warmups', async () => {
    host()
    await session.run()
    const expected = [
      'baseline',
      'pagination',
      'virtualization',
      'baseline',
      'pagination',
      'virtualization',
      'pagination',
      'virtualization',
      'baseline',
      'virtualization',
      'baseline',
      'pagination',
      'baseline',
      'pagination',
      'virtualization',
      'pagination',
      'virtualization',
      'baseline',
    ]
    expect(executed).toEqual(expected)
    expect(benchmarkSchedule().filter((s) => s.warmup)).toHaveLength(3)
    expect(session.state.value).toBe('completed')
    expect(session.completed.value).toBe(18)
    const saved = useExperimentResults().benchmark.value!
    expect(saved.warmups).toBe(1)
    expect(saved.measuredRuns).toBe(5)
    for (const values of Object.values(saved.results)) {
      expect(values).toHaveLength(5)
      expect(values.every((value) => !['run-1', 'run-2', 'run-3'].includes(value.runId))).toBe(true)
    }
    expect(useExperimentResults().latest.value).toEqual({})
    expect(ResizeMock.instances).toHaveLength(36)
    expect(handle.getContainer()!.scrollIntoView).not.toHaveBeenCalled()
    expect(handle.getContainer()!.getBoundingClientRect).toHaveBeenCalledTimes(18)
    expect(
      ResizeMock.instances.every((observer) => observer.disconnect.mock.calls.length > 0),
    ).toBe(true)
  })
  it('prevents concurrent series and cancels active work without replacing the prior complete series', async () => {
    host()
    await session.run()
    const previous = useExperimentResults().benchmark.value
    let finish!: () => void
    mountRunner.mockImplementationOnce(async (_, signal) => {
      pendingSignal = signal
      handle.run = () =>
        new Promise((resolve) => {
          finish = () => resolve(fixtureResult())
        })
      return handle
    })
    const pending = session.run()
    await flushPromises()
    const calls = mountRunner.mock.calls.length
    await session.run()
    expect(mountRunner).toHaveBeenCalledTimes(calls)
    session.cancel()
    expect(pendingSignal.aborted).toBe(true)
    expect(handle.reset).toHaveBeenCalled()
    expect(ResizeMock.instances.at(-1)!.disconnect).toHaveBeenCalled()
    finish()
    await pending
    expect(session.state.value).toBe('cancelled')
    expect(useExperimentResults().benchmark.value).toBe(previous)
  })
  it.each(['null', 'throw', 'dataset'])(
    'stops on %s errors without saving partial work and permits retry',
    async (kind) => {
      mountRunner.mockImplementationOnce(async () => {
        handle.run = async () => {
          if (kind === 'throw') throw new Error('network failed')
          return kind === 'null' ? null : fixtureResult({ receivedRecords: 3 })
        }
        return handle
      })
      host()
      await session.run()
      expect(session.state.value).toBe('error')
      expect(useExperimentResults().benchmark.value).toBeNull()
      expect(session.completed.value).toBe(0)
      await session.run()
      expect(session.state.value).toBe('completed')
    },
  )
  it.each(['hidden', 'container', 'viewport', 'unmount'])(
    'cancels on %s and releases observers/listeners',
    async (reason) => {
      const remove = vi.spyOn(document, 'removeEventListener')
      let finish!: () => void
      mountRunner.mockImplementationOnce(async (_, signal) => {
        pendingSignal = signal
        handle.run = () =>
          new Promise((resolve) => {
            finish = () => resolve(fixtureResult())
          })
        return handle
      })
      host()
      const pending = session.run()
      await flushPromises()
      if (reason === 'hidden') {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
        document.dispatchEvent(new Event('visibilitychange'))
      } else if (reason === 'container') {
        width = 700
        ResizeMock.instances.at(-1)!.fire()
      } else if (reason === 'viewport') {
        vi.stubGlobal('innerWidth', 390)
        window.dispatchEvent(new Event('resize'))
      } else wrapper.unmount()
      expect(pendingSignal.aborted).toBe(true)
      expect(remove.mock.calls.some((call) => call[0] === 'visibilitychange')).toBe(true)
      finish()
      await pending
      expect(session.state.value).toBe('cancelled')
      expect(useExperimentResults().benchmark.value).toBeNull()
    },
  )
  it('refuses hidden documents and missing resize monitoring', async () => {
    host()
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    await session.run()
    expect(session.state.value).toBe('error')
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    vi.stubGlobal('ResizeObserver', undefined)
    await session.run()
    expect(session.message.value).toBe('comparison.messages.resizeRequired')
    expect(useExperimentResults().benchmark.value).toBeNull()
    expect(fixtureConditions().cache).toBe('no-store')
  })
})
