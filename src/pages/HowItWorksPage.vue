<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'
import { BookOpen, Clock3 } from 'lucide-vue-next'
import { Badge } from '@/components/ui/badge'
import ArticleSection from '@/components/education/ArticleSection.vue'
import TableOfContents from '@/components/education/TableOfContents.vue'
import RenderingPipeline from '@/components/education/RenderingPipeline.vue'
import StrategyComparison from '@/components/education/StrategyComparison.vue'
import MetricExplanation from '@/components/education/MetricExplanation.vue'
import CodeExample from '@/components/education/CodeExample.vue'
import ReferenceLinks from '@/components/education/ReferenceLinks.vue'
import { measurementText } from '@/utils/measurement-policy'

const { t } = useLabI18n()

const article = useTemplateRef<HTMLElement>('article')

const sections = [
  {
    id: 'problem',
    get title() {
      return t('education.sections.problem')
    },
  },
  {
    id: 'response-to-pixels',
    get title() {
      return t('education.sections.response')
    },
  },
  {
    id: 'strategies',
    get title() {
      return t('education.sections.strategies')
    },
  },
  {
    id: 'metrics',
    get title() {
      return t('education.sections.metrics')
    },
  },
  {
    id: 'methodology',
    get title() {
      return t('education.sections.methodology')
    },
  },
  {
    id: 'profiling',
    get title() {
      return t('education.sections.profiling')
    },
  },
  {
    id: 'limitations',
    get title() {
      return t('education.sections.limitations')
    },
  },
  {
    id: 'further-reading',
    get title() {
      return t('education.sections.references')
    },
  },
]

function navigateToSection(id: string) {
  if (!sections.some((section) => section.id === id)) return
  const heading = article.value?.querySelector<HTMLElement>(`#${id}-heading`)
  heading?.scrollIntoView({ block: 'start', behavior: 'auto' })
  heading?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="min-w-0 space-y-8">
    <header class="rounded-xl border bg-surface p-5 sm:p-8">
      <!-- prettier-ignore -->
      <Badge variant="outline" class="mb-4 gap-2 text-primary">
        <BookOpen class="size-3.5" aria-hidden="true" />{{ t('education.badge') }}
      </Badge>

      <h2 class="text-3xl font-semibold tracking-tight">{{ t('common.navigation.education') }}</h2>
      <p class="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">
        {{ t('education.intro') }}
      </p>
      <!-- prettier-ignore -->
      <p class="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Clock3 class="size-3.5" aria-hidden="true" />{{ t('education.readingTime') }}
      </p>

      <div class="mt-5 flex flex-wrap gap-3">
        <RouterLink
          to="/baseline"
          class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus-ring"
        >
          {{ t('education.openExperiments') }}
        </RouterLink>
        <RouterLink
          to="/comparison"
          class="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted focus-ring"
        >
          {{ t('education.openComparison') }}
        </RouterLink>
      </div>
    </header>

    <div class="grid min-w-0 items-start gap-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
      <TableOfContents :sections="sections" @select="navigateToSection" />

      <article
        ref="article"
        :aria-label="t('education.region')"
        class="min-w-0 max-w-3xl space-y-10"
      >
        <ArticleSection id="problem" number="01" :title="t('education.sections.problem')">
          <p>
            <strong>{{ t('education.problem.claim') }}</strong>
            {{ t('education.problem.body') }}
          </p>
          <figure
            :aria-label="t('education.problem.diagramRegion')"
            class="rounded-xl border bg-surface p-4"
          >
            <figcaption class="mb-4 text-xs font-semibold text-foreground">
              {{ t('education.problem.diagramCaption') }}
            </figcaption>
            <ol class="grid gap-2 sm:grid-cols-[1fr_2fr]">
              <li class="rounded-lg bg-accent p-3 text-xs text-primary">
                {{ t('education.problem.responseMilestone') }}
              </li>
              <li class="rounded-lg border bg-background p-3 text-xs text-foreground">
                {{ t('education.problem.interfaceMilestone') }}
              </li>
            </ol>
          </figure>
          <i18n-t scope="global" keypath="education.problem.flow" tag="p">
            <template #fetch><code>fetch</code></template>
            <template #body><code>response.text()</code></template>
            <template #parse><code>JSON.parse</code></template>
          </i18n-t>
        </ArticleSection>

        <ArticleSection
          id="response-to-pixels"
          number="02"
          :title="t('education.sections.response')"
        >
          <RenderingPipeline />
          <h4>{{ t('education.reactivity.heading') }}</h4>
          <i18n-t scope="global" keypath="education.reactivity.explanation" tag="p">
            <template #reference>
              <a
                href="https://vuejs.org/guide/extras/reactivity-in-depth.html"
                class="rounded-sm focus-ring"
              >
                {{ t('education.reactivity.link') }}
              </a>
            </template>
          </i18n-t>
          <h4>{{ t('education.vdom.heading') }}</h4>
          <i18n-t scope="global" keypath="education.vdom.body" tag="p">
            <template #key><code>:key="order.id"</code></template>
            <template #reference>
              <a
                href="https://vuejs.org/guide/extras/rendering-mechanism.html"
                class="rounded-sm focus-ring"
              >
                {{ t('education.vdom.link') }}
              </a>
            </template>
          </i18n-t>
          <h4>{{ t('education.mainThread.heading') }}</h4>
          <i18n-t scope="global" keypath="education.mainThread.body" tag="p">
            <template #reference>
              <a href="https://web.dev/articles/optimize-long-tasks/" class="rounded-sm focus-ring">
                {{ t('education.mainThread.link') }}
              </a>
            </template>
          </i18n-t>
        </ArticleSection>

        <ArticleSection id="strategies" number="03" :title="t('education.sections.strategies')">
          <StrategyComparison />
        </ArticleSection>

        <ArticleSection id="metrics" number="04" :title="t('education.sections.metrics')">
          <i18n-t scope="global" keypath="education.metrics.intro" tag="p">
            <template #unmeasured>
              <strong>{{ t('common.states.unmeasured') }}</strong>
            </template>
            <template #na>
              <strong>{{ t('common.states.na') }}</strong>
            </template>
            <template #zero><strong>0</strong></template>
          </i18n-t>
          <MetricExplanation />
          <p>{{ measurementText.guide }}</p>
          <p>{{ t('education.localeNote') }}</p>
          <i18n-t scope="global" keypath="education.metrics.patchBoundary" tag="p">
            <template #reference>
              <!-- prettier-ignore -->
              <a href="https://vuejs.org/api/general.html#nexttick" class="rounded-sm focus-ring">nextTick</a>
            </template>
          </i18n-t>
        </ArticleSection>

        <ArticleSection id="methodology" number="05" :title="t('education.sections.methodology')">
          <p>
            {{ t('education.methodology.schedule') }}
          </p>
          <div class="rounded-xl border bg-surface p-4 text-xs leading-6">
            <p>
              <strong>{{ t('education.methodology.rotationLabel') }}</strong>
              {{ t('education.methodology.rotation') }}
            </p>
          </div>
          <p>
            {{ t('education.methodology.statistics') }}
          </p>
          <CodeExample
            :label="t('education.methodology.formulaCaption')"
            :code="t('education.methodology.formulas')"
          />
          <p>
            {{ t('education.methodology.relativeLimits') }}
          </p>
          <i18n-t scope="global" keypath="education.methodology.conditions" tag="p">
            <template #cache><code>cache: 'no-store'</code></template>
          </i18n-t>
        </ArticleSection>

        <ArticleSection id="profiling" number="06" :title="t('education.sections.profiling')">
          <CodeExample :label="t('education.profiling.serve')" code="pnpm build&#10;pnpm preview" />
          <ol class="list-decimal space-y-2 pl-5">
            <i18n-t scope="global" keypath="education.profiling.network" tag="li">
              <template #network><strong>Network</strong></template>
              <template #file><code>orders.json</code></template>
            </i18n-t>
            <i18n-t scope="global" keypath="education.profiling.record" tag="li">
              <template #performance><strong>Performance</strong></template>
            </i18n-t>
            <i18n-t scope="global" keypath="education.profiling.main" tag="li">
              <template #main><strong>Main</strong></template>
            </i18n-t>
            <i18n-t scope="global" keypath="education.profiling.marks" tag="li">
              <template #start><code>baseline:&lt;runId&gt;:fetch-start</code></template>
              <template #body><code>body-ready</code></template>
              <template #ready><code>dom-ready</code></template>
            </i18n-t>
            <i18n-t scope="global" keypath="education.profiling.tools" tag="li">
              <template #bottom><strong>Bottom-up</strong></template>
              <template #tree><strong>Call Tree</strong></template>
              <template #screenshots><strong>Screenshots</strong></template>
            </i18n-t>
            <i18n-t scope="global" keypath="education.profiling.repeat" tag="li">
              <template #reference>
                <a
                  href="https://developer.chrome.com/docs/devtools/performance/reference/"
                  class="rounded-sm focus-ring"
                >
                  {{ t('education.profiling.reference') }}
                </a>
              </template>
            </i18n-t>
          </ol>
          <p>
            {{ t('education.profiling.overhead') }}
          </p>
        </ArticleSection>

        <ArticleSection id="limitations" number="07" :title="t('education.sections.limitations')">
          <ul class="list-disc space-y-2 pl-5">
            <li>
              {{ t('education.limitations.backend') }}
            </li>
            <li>
              {{ t('education.limitations.scope') }}
            </li>
            <li>
              {{ t('education.limitations.pixels') }}
            </li>
            <li>
              {{ t('education.limitations.support') }}
            </li>
            <li>
              {{ t('education.limitations.generalization') }}
            </li>
          </ul>
        </ArticleSection>

        <ArticleSection
          id="further-reading"
          number="08"
          :title="t('education.sections.references')"
        >
          <p>
            {{ t('education.references.intro') }}
          </p>
          <ReferenceLinks />
          <div class="flex flex-wrap gap-4 pt-3">
            <RouterLink to="/baseline" class="rounded-sm font-medium focus-ring">
              {{ t('education.tryExperiments') }}
            </RouterLink>
            <RouterLink to="/comparison" class="rounded-sm font-medium focus-ring">
              {{ t('education.compareResults') }}
            </RouterLink>
          </div>
        </ArticleSection>
      </article>
    </div>
  </div>
</template>
