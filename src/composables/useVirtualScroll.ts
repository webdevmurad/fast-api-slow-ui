import { computed, ref, watch, type Ref } from 'vue'
import { calculateVirtualRange } from '@/utils/virtual-range'

export function useVirtualScroll(
  totalItems: Readonly<Ref<number>>,
  viewport: Readonly<Ref<HTMLElement | null>>,
  header: Readonly<Ref<HTMLElement | null>>,
  rowHeight = 40,
  overscan = 5,
) {
  const scrollTop = ref(0)
  const viewportHeight = ref(0)

  const range = computed(() =>
    calculateVirtualRange({
      totalItems: totalItems.value,
      rowHeight,
      viewportHeight: viewportHeight.value,
      scrollTop: scrollTop.value,
      overscan,
    }),
  )

  function syncScroll() {
    const element = viewport.value
    if (!element) return

    scrollTop.value = element.scrollTop

    // Clamp elastic overscroll and positions left behind by a resize/data shrink.
    const clamped = range.value.scrollTop
    if (element.scrollTop !== clamped) element.scrollTop = clamped
    scrollTop.value = clamped
  }

  watch(
    [viewport, header],
    ([element, heading], _, onCleanup) => {
      if (!element || !heading) return

      function measure() {
        // Sticky header covers the top of the scrollport; only the rest shows rows.
        // clientHeight also excludes a horizontal scrollbar when one is present.
        viewportHeight.value = Math.max(0, element!.clientHeight - heading!.offsetHeight)
        syncScroll()
      }

      measure()
      element.addEventListener('scroll', syncScroll, { passive: true })

      const observer = new ResizeObserver(measure)
      observer.observe(element)
      observer.observe(heading)

      onCleanup(() => {
        observer.disconnect()
        element.removeEventListener('scroll', syncScroll)
      })
    },
    { flush: 'post', immediate: true },
  )

  watch(totalItems, syncScroll, { flush: 'post' })

  return { range }
}
