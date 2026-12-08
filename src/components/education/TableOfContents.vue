<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { List } from 'lucide-vue-next'

const { t } = useLabI18n()
defineProps<{ sections: readonly { id: string; title: string }[] }>()
defineEmits<{ select: [id: string] }>()
</script>
<template>
  <nav :aria-label="t('education.toc')" class="rounded-xl border bg-surface p-4 lg:sticky lg:top-6">
    <p class="mb-3 flex items-center gap-2 text-xs font-semibold">
      <List class="size-4 text-primary" aria-hidden="true" />{{ t('education.toc') }}
    </p>
    <ol class="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
      <li v-for="(section, index) in sections" :key="section.id">
        <button
          type="button"
          class="flex min-h-10 w-full cursor-pointer items-start gap-2 rounded-lg px-2 py-2 text-left text-xs leading-5 text-muted-foreground transition-colors hover:bg-accent hover:text-primary motion-reduce:transition-none focus-ring"
          :aria-controls="`${section.id}-heading`"
          @click="$emit('select', section.id)"
        >
          <span class="font-mono text-primary">{{ String(index + 1).padStart(2, '0') }}</span>{{
            section.title
          }}
        </button>
      </li>
    </ol>
  </nav>
</template>
