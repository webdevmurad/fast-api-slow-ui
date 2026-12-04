<script setup lang="ts">
import { Info } from 'lucide-vue-next'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
defineProps<{ label: string; description: string }>()
</script>

<template>
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger as-child>
        <button
          type="button"
          :aria-label="`About ${label}`"
          :title="description"
          class="shrink-0 rounded-sm text-muted-foreground focus-ring"
        >
          <Info class="size-3.5" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent class="max-w-xs text-xs leading-5">{{ description }}</TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>
