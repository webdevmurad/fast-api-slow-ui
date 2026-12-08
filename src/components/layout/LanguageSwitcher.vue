<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { useLabI18n, setLocale } from '@/i18n'
import { supportedLocales } from '@/i18n/types'
import { measurementBusy } from '@/i18n/measurement-lock'

const { t, locale } = useLabI18n()
</script>
<template>
  <div class="min-w-0">
    <div
      role="group"
      :aria-label="t('common.language.label')"
      class="flex gap-1"
      :aria-describedby="measurementBusy ? 'language-lock-reason' : undefined"
    >
      <Button
        v-for="language in supportedLocales"
        :key="language"
        type="button"
        size="sm"
        :variant="locale === language ? 'default' : 'outline'"
        :aria-label="t(`common.language.${language}`)"
        :aria-pressed="locale === language"
        :disabled="measurementBusy"
        @click="setLocale(language)"
        >{{ language.toUpperCase() }}</Button
      >
    </div>
    <p
      v-if="measurementBusy"
      id="language-lock-reason"
      role="status"
      class="mt-2 max-w-56 text-xs leading-5 text-muted-foreground"
    >
      {{ t('common.language.locked') }}
    </p>
  </div>
</template>
