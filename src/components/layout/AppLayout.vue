<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { ArrowDown, FlaskConical } from 'lucide-vue-next'
import { RouterView } from 'vue-router'
import { useTemplateRef } from 'vue'
import AppHeader from './AppHeader.vue'
import AppFooter from './AppFooter.vue'
import ExperimentNavigation from '@/components/experiments/ExperimentNavigation.vue'
import { Badge } from '@/components/ui/badge'

const { t } = useLabI18n()

const main = useTemplateRef<HTMLElement>('main')
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <a
      href="#main-content"
      class="sr-only fixed top-3 left-3 z-50 rounded-lg bg-surface px-4 py-3 focus:not-sr-only focus-ring"
      @click.prevent="main?.focus()"
    >
      {{ t('common.skip') }}
    </a>
    <AppHeader />
    <main
      id="main-content"
      ref="main"
      tabindex="-1"
      class="mx-auto w-full max-w-7xl flex-1 px-5 pt-9 pb-12 outline-none sm:px-8 sm:pt-12"
    >
      <div class="mb-8 flex flex-wrap items-start justify-between gap-5">
        <div class="max-w-2xl">
          <p
            class="mb-3 flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase"
          >
            <FlaskConical class="size-3.5" aria-hidden="true" /> {{ t('common.lab') }}
          </p>
          <h1 class="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
            {{ t('common.heroTitle') }}
          </h1>
          <p class="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
            {{ t('common.heroDescription') }}
          </p>
        </div>
        <Badge
          variant="outline"
          class="mt-1 gap-2 bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground"
        >
          <span class="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          {{ t('common.preview') }}
        </Badge>
      </div>

      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs font-medium tracking-wide text-muted-foreground">
          {{ t('common.choose') }}
        </p>
        <span class="flex items-center gap-1.5 text-xs text-muted-foreground"
          >{{ t('common.approaches') }} <ArrowDown class="size-3" aria-hidden="true"
        /></span>
      </div>
      <ExperimentNavigation />
      <div class="mt-8 sm:mt-10">
        <RouterView />
      </div>
    </main>
    <AppFooter />
  </div>
</template>
