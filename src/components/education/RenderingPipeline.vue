<script setup lang="ts">
const steps = [
  'HTTP response',
  'Body reading',
  'JSON parsing',
  'Reactive state update',
  'Vue scheduler',
  'Render and DOM patching',
  'Browser rendering',
]
const browserSteps = [
  { title: 'Style', detail: 'Resolve matching CSS and computed styles.' },
  { title: 'Layout', detail: 'Determine element sizes and positions.' },
  { title: 'Paint', detail: 'Record drawing instructions for visual content.' },
  { title: 'Rasterization', detail: 'Turn drawing instructions into pixels in tiles.' },
  { title: 'Composite', detail: 'Combine layers to produce a frame.' },
]
</script>
<template>
  <div class="space-y-5">
    <figure
      class="rounded-xl border bg-surface p-4"
      aria-label="Simplified response-to-pixels pipeline"
    >
      <figcaption class="mb-4 text-xs font-semibold text-foreground">
        Response → application work → browser rendering
      </figcaption>
      <ol class="grid gap-2 sm:grid-cols-2">
        <li
          v-for="(step, index) in steps"
          :key="step"
          class="flex items-center gap-3 rounded-lg border bg-background p-3 text-xs text-foreground"
          data-pipeline-step
        >
          <span class="font-mono text-primary" aria-hidden="true">{{ index + 1 }} →</span>{{ step }}
        </li>
      </ol>
      <p class="mt-3 text-xs leading-5">
        Simplified dependency model, not a measured timeline. Work may overlap or be scheduled
        across frames.
      </p>
    </figure>
    <figure
      aria-label="Simplified browser rendering stages"
      class="rounded-xl border bg-surface p-4"
    >
      <figcaption class="mb-4 text-xs font-semibold text-foreground">
        Inside browser rendering
      </figcaption>
      <ol class="space-y-2">
        <li
          v-for="step in browserSteps"
          :key="step.title"
          class="rounded-lg bg-background p-3 text-xs"
        >
          <strong>{{ step.title }}</strong> · {{ step.detail }}
        </li>
      </ol>
      <p class="mt-3 text-xs leading-5">
        Not every DOM change requires every stage. Compositor and raster work can run away from the
        main thread; details depend on the browser and the change.
      </p>
    </figure>
  </div>
</template>
