<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { ArrowUpRight, FlaskConical, Github } from 'lucide-vue-next'
import { RouterLink, useRoute } from 'vue-router'
import LanguageSwitcher from './LanguageSwitcher.vue'

const { t } = useLabI18n()
const route = useRoute()
const isExperiment = () => ['baseline', 'pagination', 'virtualization'].includes(String(route.name))
</script>

<template>
  <header class="border-b bg-surface">
    <div
      class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-5 py-5 sm:px-8"
    >
      <RouterLink to="/baseline" class="flex min-w-0 items-center gap-3 rounded-lg focus-ring">
        <span
          class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
        >
          <FlaskConical class="size-5" aria-hidden="true" />
        </span>
        <span>
          <span class="block text-base font-semibold tracking-tight">Fast API, Slow UI</span>
          <span class="block text-xs leading-5 text-muted-foreground">{{
            t('common.subtitle')
          }}</span>
        </span>
      </RouterLink>

      <nav
        :aria-label="t('common.navigation.label')"
        class="order-last flex w-full flex-wrap items-center gap-1 sm:gap-2 lg:order-none lg:w-auto"
      >
        <RouterLink
          to="/baseline"
          :aria-current="isExperiment() ? 'page' : undefined"
          class="rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted hover:text-primary motion-reduce:transition-none focus-ring"
          :class="isExperiment() ? 'bg-accent text-primary' : 'text-muted-foreground'"
        >
          {{ t('common.navigation.experiments') }}
        </RouterLink>
        <RouterLink
          to="/comparison"
          :aria-current="route.name === 'comparison' ? 'page' : undefined"
          class="rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted hover:text-primary motion-reduce:transition-none focus-ring"
          :class="route.name === 'comparison' ? 'bg-accent text-primary' : 'text-muted-foreground'"
        >
          {{ t('common.navigation.comparison') }}
        </RouterLink>
        <RouterLink
          to="/how-it-works"
          :aria-current="route.name === 'how-it-works' ? 'page' : undefined"
          class="rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted hover:text-primary motion-reduce:transition-none focus-ring"
          :class="
            route.name === 'how-it-works' ? 'bg-accent text-primary' : 'text-muted-foreground'
          "
        >
          {{ t('common.navigation.education') }}
        </RouterLink>
      </nav>

      <div class="flex flex-wrap items-center gap-3">
        <LanguageSwitcher />
        <a
          href="https://github.com/webdevmurad/fast-api-slow-ui"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="t('common.githubLabel')"
          class="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted focus-ring"
        >
          <Github class="size-4" aria-hidden="true" />
          GitHub
          <ArrowUpRight class="size-3.5 text-muted-foreground" aria-hidden="true" />
        </a>
      </div>
    </div>
  </header>
</template>
