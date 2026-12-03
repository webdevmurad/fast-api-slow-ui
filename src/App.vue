<script setup lang="ts">
import { FlaskConical } from 'lucide-vue-next'
import { RouterLink, RouterView } from 'vue-router'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

const experiments = [
  { path: '/baseline', label: 'Baseline' },
  { path: '/pagination', label: 'Pagination' },
  { path: '/virtualization', label: 'Virtualization' },
]
</script>

<template>
  <div class="mx-auto min-h-screen max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
    <header>
      <div class="flex flex-wrap items-center gap-3">
        <FlaskConical class="size-6 text-primary" aria-hidden="true" />
        <h1 class="text-2xl font-semibold tracking-tight">Fast API, Slow UI</h1>
        <Badge variant="secondary">Frontend Performance Lab</Badge>
      </div>
      <p class="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
        Explore why a fast API response does not guarantee a fast interface.
      </p>
    </header>

    <Separator class="my-6" />

    <nav aria-label="Experiments" class="mb-6 flex flex-wrap gap-2">
      <RouterLink
        v-for="experiment in experiments"
        :key="experiment.path"
        :to="experiment.path"
        class="rounded-lg px-4 py-2 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        active-class="bg-primary/10 text-primary"
      >
        {{ experiment.label }}
      </RouterLink>
    </nav>

    <main>
      <Card class="shadow-none">
        <CardContent class="p-6">
          <RouterView />
        </CardContent>
      </Card>
    </main>

    <footer class="mt-6 text-xs leading-5 text-muted-foreground">
      Infrastructure ready. Experiments and measurements will be added in later tasks.
    </footer>
  </div>
</template>
