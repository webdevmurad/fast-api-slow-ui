<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { computed } from 'vue'
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'

const { t, num } = useLabI18n()

const props = defineProps<{
  currentPage: number
  totalPages: number
  totalOrders: number
  startIndex: number
  endIndex: number
}>()
defineEmits<{ change: [page: number] }>()

const pageNumbers = computed(() => {
  const first = Math.max(1, Math.min(props.currentPage - 2, props.totalPages - 4))
  return Array.from({ length: Math.min(5, props.totalPages) }, (_, index) => first + index)
})
</script>

<template>
  <nav
    v-if="totalPages > 0"
    :aria-label="t('experiments.pagination.region')"
    class="border-t px-4 py-4 sm:px-6"
  >
    <div
      class="flex flex-wrap items-center justify-between gap-2 text-xs leading-5 text-muted-foreground"
      aria-live="polite"
      aria-atomic="true"
    >
      <p>
        {{
          t('experiments.pagination.range', {
            start: num(startIndex + 1),
            end: num(endIndex),
            total: num(totalOrders),
          })
        }}
      </p>
      <p>
        {{
          t('experiments.pagination.position', { page: num(currentPage), total: num(totalPages) })
        }}
      </p>
    </div>
    <div class="mt-3 flex flex-wrap items-center justify-center gap-1">
      <Button
        type="button"
        variant="outline"
        :aria-label="t('experiments.pagination.first')"
        :title="t('experiments.pagination.first')"
        class="h-8 w-7 bg-surface p-0 sm:w-8"
        :disabled="currentPage === 1"
        @click="$emit('change', 1)"
      >
        <ChevronFirst class="size-4" aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="outline"
        :aria-label="t('experiments.pagination.previous')"
        :title="t('experiments.pagination.previous')"
        class="h-8 w-7 bg-surface p-0 sm:w-8"
        :disabled="currentPage === 1"
        @click="$emit('change', currentPage - 1)"
      >
        <ChevronLeft class="size-4" aria-hidden="true" />
      </Button>
      <Button
        v-for="page in pageNumbers"
        :key="page"
        type="button"
        :variant="page === currentPage ? 'default' : 'outline'"
        :aria-label="t('experiments.pagination.go', { page: num(page) })"
        :aria-current="page === currentPage ? 'page' : undefined"
        class="h-8 w-7 p-0 text-xs sm:w-8"
        @click="$emit('change', page)"
      >
        {{ num(page) }}
      </Button>
      <Button
        type="button"
        variant="outline"
        :aria-label="t('experiments.pagination.next')"
        :title="t('experiments.pagination.next')"
        class="h-8 w-7 bg-surface p-0 sm:w-8"
        :disabled="currentPage === totalPages"
        @click="$emit('change', currentPage + 1)"
      >
        <ChevronRight class="size-4" aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="outline"
        :aria-label="t('experiments.pagination.last')"
        :title="t('experiments.pagination.last')"
        class="h-8 w-7 bg-surface p-0 sm:w-8"
        :disabled="currentPage === totalPages"
        @click="$emit('change', totalPages)"
      >
        <ChevronLast class="size-4" aria-hidden="true" />
      </Button>
    </div>
  </nav>
</template>
