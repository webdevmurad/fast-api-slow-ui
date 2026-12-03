<script setup lang="ts">
import { LoaderCircle, Play, RotateCcw } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'

withDefaults(defineProps<{ disabled?: boolean; loading?: boolean }>(), {
  disabled: true,
  loading: false,
})
defineEmits<{ run: []; reset: [] }>()
</script>

<template>
  <div class="flex flex-wrap gap-2" role="group" aria-label="Experiment controls">
    <Button
      type="button"
      :disabled="disabled || loading"
      :aria-busy="loading"
      class="h-10 gap-2 px-4"
      @click="$emit('run')"
    >
      <LoaderCircle
        v-if="loading"
        class="size-4 animate-spin motion-reduce:animate-none"
        aria-hidden="true"
      />
      <Play v-else class="size-4" aria-hidden="true" />
      {{ loading ? 'Running…' : 'Run experiment' }}
    </Button>
    <Button
      type="button"
      variant="outline"
      :disabled="disabled"
      class="h-10 gap-2 bg-surface px-4"
      @click="$emit('reset')"
    >
      <RotateCcw class="size-4" aria-hidden="true" /> Reset
    </Button>
  </div>
</template>
