<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { Info } from 'lucide-vue-next'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

const { t } = useLabI18n()
defineProps<{ label: string; description: string }>()
</script>

<template>
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger as-child>
        <button
          type="button"
          :aria-label="t('performance.about', { label })"
          :title="description"
          class="shrink-0 cursor-pointer rounded-sm text-muted-foreground transition-colors hover:text-primary motion-reduce:transition-none focus-ring"
        >
          <Info class="size-3.5" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent class="max-w-xs text-xs leading-5">{{ description }}</TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>
