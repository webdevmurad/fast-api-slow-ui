import { computed, shallowRef } from 'vue'

const active = shallowRef(0)
export const measurementBusy = computed(() => active.value > 0)

// Each run owns a token: releasing a stale run cannot unlock a newer one.
export function acquireMeasurementLock() {
  active.value++
  let released = false

  return () => {
    if (released) return
    released = true
    active.value--
  }
}
