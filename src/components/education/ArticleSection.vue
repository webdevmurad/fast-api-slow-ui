<script setup lang="ts">
import { useLabI18n } from '@/i18n'

const { t } = useLabI18n()
defineProps<{ id: string; number: string; title: string }>()
</script>
<template>
  <section :aria-labelledby="`${id}-heading`" class="min-w-0 border-t pt-8">
    <p class="mb-2 text-xs font-semibold tracking-widest text-primary">
      {{ t('education.sectionNumber', { number }) }}
    </p>
    <h3
      :id="`${id}-heading`"
      tabindex="-1"
      class="mb-5 scroll-mt-6 rounded-sm text-xl font-semibold tracking-tight focus-ring"
    >
      {{ title }}
    </h3>
    <div class="education-copy space-y-4 text-sm leading-7 text-muted-foreground"><slot /></div>
  </section>
</template>
<style scoped>
.education-copy :deep(strong),
.education-copy :deep(h4) {
  color: var(--foreground);
}
.education-copy :deep(h4) {
  font-weight: 600;
}
.education-copy :deep(a) {
  color: var(--primary);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.education-copy :deep(code) {
  font-size: 0.8rem;
  overflow-wrap: anywhere;
}
</style>
