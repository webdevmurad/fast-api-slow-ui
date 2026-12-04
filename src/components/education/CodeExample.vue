<script setup lang="ts">
defineProps<{ label: string; code: string }>()
</script>
<template>
  <figure class="min-w-0 overflow-hidden rounded-lg border bg-background">
    <figcaption class="border-b px-4 py-2 text-xs font-medium text-foreground">
      {{ label }}
    </figcaption>
    <pre
      tabindex="0"
      class="overflow-x-auto p-4 text-xs leading-6 text-foreground focus-ring"
      :aria-label="label"
    ><code>{{ code }}</code></pre>
  </figure>
</template>
