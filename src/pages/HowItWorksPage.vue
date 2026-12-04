<script setup lang="ts">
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

const article = useTemplateRef<HTMLElement>('article')
const sections = [
  { id: 'problem', title: 'The problem' },
  { id: 'response-to-pixels', title: 'From response to pixels' },
  { id: 'strategies', title: 'Rendering strategies' },
  { id: 'metrics', title: 'Understanding metrics' },
  { id: 'methodology', title: 'Benchmark methodology' },
  { id: 'profiling', title: 'Profiling with Chrome DevTools' },
  { id: 'limitations', title: 'Limitations' },
  { id: 'further-reading', title: 'Further reading' },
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
      <Badge variant="outline" class="mb-4 gap-2 text-primary"
        ><BookOpen class="size-3.5" aria-hidden="true" />Field guide</Badge
      >
      <h2 class="text-3xl font-semibold tracking-tight">How it works</h2>
      <p class="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">
        Follow the journey from an HTTP response to a rendered table. Learn what this lab measures,
        what it leaves out, and how to investigate the difference yourself.
      </p>
      <p class="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Clock3 class="size-3.5" aria-hidden="true" />About 7 minutes · No performance claims
        without measurements
      </p>
      <div class="mt-5 flex flex-wrap gap-3">
        <RouterLink
          to="/baseline"
          class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus-ring"
          >Open Experiments</RouterLink
        >
        <RouterLink
          to="/comparison"
          class="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted focus-ring"
          >Open Comparison</RouterLink
        >
      </div>
    </header>
    <div class="grid min-w-0 items-start gap-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
      <TableOfContents :sections="sections" @select="navigateToSection" />
      <article ref="article" aria-label="How it works guide" class="min-w-0 max-w-3xl space-y-10">
        <ArticleSection id="problem" number="01" title="The problem">
          <p>
            <strong>A fast API response does not guarantee a fast user interface.</strong> Receiving
            a response still leaves body reading, JSON parsing, state updates, component work and
            DOM changes. The browser then has to do the necessary work to produce a frame. Network
            time is only part of the wait.
          </p>
          <figure
            aria-label="Hypothetical response and visible interface timeline"
            class="rounded-xl border bg-surface p-4"
          >
            <figcaption class="mb-4 text-xs font-semibold text-foreground">
              Hypothetical example · not Benchmark results · not drawn to scale
            </figcaption>
            <ol class="grid gap-2 sm:grid-cols-[1fr_2fr]">
              <li class="rounded-lg bg-accent p-3 text-xs text-primary">HTTP response at 100 ms</li>
              <li class="rounded-lg border bg-background p-3 text-xs text-foreground">
                Application and browser work → visible interface at 1,500 ms
              </li>
            </ol>
          </figure>
          <p>
            These illustrative milestones are not separate durations to add together. In this lab,
            <code>fetch</code> is followed by <code>response.text()</code> and explicit
            <code>JSON.parse</code>; the parsed orders are then assigned to Vue state.
          </p>
        </ArticleSection>
        <ArticleSection id="response-to-pixels" number="02" title="From response to pixels">
          <RenderingPipeline />
          <h4>Reactivity schedules work; it does not draw pixels</h4>
          <p>
            When an effect reads reactive state, Vue tracks the dependency. A relevant write
            notifies dependent effects and schedules component work. Vue batches queued updates
            rather than patching the DOM for every individual assignment.
            <a
              href="https://vuejs.org/guide/extras/reactivity-in-depth.html"
              class="rounded-sm focus-ring"
              >Reactivity in Depth</a
            >
            explains this connection.
          </p>
          <h4>Virtual DOM and stable identity</h4>
          <p>
            A component render produces virtual nodes describing its output. Vue compares the new
            representation with the previous one and patches the required DOM changes, using
            compiler information to skip unnecessary work. Stable
            <code>:key="order.id"</code> identifies rows during reconciliation; it does not track
            reactive dependencies. Our initial runs recreate the table, so keys do not eliminate
            initial row creation. See
            <a
              href="https://vuejs.org/guide/extras/rendering-mechanism.html"
              class="rounded-sm focus-ring"
              >Rendering Mechanism</a
            >.
          </p>
          <h4>Main thread and long tasks</h4>
          <p>
            A JavaScript task runs to completion: another input task cannot interrupt it. Large
            parsing or DOM workloads can therefore delay event handling. A Long Task occupies the UI
            thread for at least 50 ms; it need not originate in Vue. Smaller tasks and rendering
            delays can still hurt responsiveness. See
            <a href="https://web.dev/articles/optimize-long-tasks/" class="rounded-sm focus-ring"
              >Optimize long tasks</a
            >.
          </p>
        </ArticleSection>
        <ArticleSection id="strategies" number="03" title="Rendering strategies">
          <StrategyComparison />
        </ArticleSection>
        <ArticleSection id="metrics" number="04" title="Understanding metrics">
          <p>
            Every strategy uses the same measurement lifecycle. Old rows are removed before timing;
            a completed result is published after collection. <strong>Not measured</strong> means no
            completed run, <strong>N/A</strong> means unavailable, and <strong>0</strong> is a real
            measured zero.
          </p>
          <MetricExplanation />
          <p>
            Long Tasks are filtered from fetch start to the estimated frame opportunity, or DOM
            ready if that estimate is unavailable. An observer starts before timing and uses
            <code>takeRecords()</code> around a 100 ms delivery grace period outside the measured
            durations. This bounded collection can still miss later notifications.
          </p>
          <p>
            <a href="https://vuejs.org/api/general.html#nexttick" class="rounded-sm focus-ring"
              >nextTick</a
            >
            waits for the relevant Vue DOM patch, not Paint. The dashboard timeline preserves real
            gaps between fetch/body, parse and DOM stages; it does not infer Style, Layout or Paint
            durations.
          </p>
        </ArticleSection>
        <ArticleSection id="methodology" number="05" title="Benchmark methodology">
          <p>
            Benchmark reuses the visible experiment components sequentially: one warmup per
            strategy, then five measured runs each. Warmups reduce first-use effects but cannot
            eliminate JIT or other variability. The three warmups are excluded from statistics; the
            complete series contains 18 runs.
          </p>
          <div class="rounded-xl border bg-surface p-4 text-xs leading-6">
            <p>
              <strong>Rotating order:</strong> Baseline → Pagination → Virtualization in round 1;
              Pagination → Virtualization → Baseline in round 2; Virtualization → Baseline →
              Pagination in round 3. Rounds 4 and 5 repeat rounds 1 and 2.
            </p>
          </div>
          <p>
            Median is the middle sorted value, or the average of the middle two. It is less
            sensitive to an extreme sample; Min–Max exposes the observed spread. Nulls are skipped
            with availability shown, such as 4/5. No outliers are discarded. Time to DOM Ready uses
            its own samples, not a sum of stage medians.
          </p>
          <CodeExample
            label="Relative timing formulas · Benchmark uses medians"
            code="Reduction (%) = (baseline - optimized) / baseline × 100&#10;Speedup ratio = baseline / optimized"
          />
          <p>
            Missing or zero denominators make comparisons unavailable. A negative reduction means
            slower for that metric; a smaller row count does not establish an overall application
            speedup. Five samples do not establish statistical significance.
          </p>
          <p>
            All runs use the same JSON and <code>cache: 'no-store'</code>; DNS, connections and
            server/CDN caches can remain warm. The runner records viewport and container dimensions
            and stops on hiding or resizing. CPU, browser version, JIT, garbage collection, network,
            background processes, extensions and thermal throttling still influence results.
          </p>
        </ArticleSection>
        <ArticleSection id="profiling" number="06" title="Profiling with Chrome DevTools">
          <CodeExample label="Serve the production build" code="pnpm build&#10;pnpm preview" />
          <ol class="list-decimal space-y-2 pl-5">
            <li>
              Open the production preview and Chrome DevTools. In <strong>Network</strong>, run one
              experiment and select <code>orders.json</code>; inspect Timing and response sizes.
            </li>
            <li>
              Open <strong>Performance</strong>, start recording and run the chosen experiment
              again. Wait for the table and measurement finalization, then stop recording.
            </li>
            <li>
              Inspect the <strong>Main</strong> thread track for task ordering and duration. Locate
              Scripting, Recalculate Style, Layout and Paint, and check for long tasks.
              Raster/compositor work may appear on other tracks.
            </li>
            <li>
              Find User Timing marks/measures named <code>baseline:&lt;runId&gt;:fetch-start</code>,
              <code>body-ready</code>, <code>dom-ready</code> and interval measures. Measurement
              details contains the run ID; only the last 20 runs of owned entries are retained.
            </li>
            <li>
              Use <strong>Bottom-up</strong> to aggregate costly work, <strong>Call Tree</strong> to
              follow caller hierarchy, and optional <strong>Screenshots</strong> to relate events to
              sampled frames. Screenshots are not an exact pixel-visibility timer.
            </li>
            <li>
              Repeat for other strategies with matching settings. The
              <a
                href="https://developer.chrome.com/docs/devtools/performance/reference/"
                class="rounded-sm focus-ring"
                >official Performance reference</a
              >
              covers these tools.
            </li>
          </ol>
          <p>
            DevTools recording, screenshots and throttling can change performance. Record those
            conditions; do not silently combine separate profiling sessions with Benchmark samples.
            Profile Style, Layout, Paint and Composite manually—the lab does not measure them
            independently.
          </p>
        </ArticleSection>
        <ArticleSection id="limitations" number="07" title="Limitations">
          <ul class="list-disc space-y-2 pl-5">
            <li>
              Static JSON isolates client work; this is not backend performance or general load
              testing.
            </li>
            <li>
              The focus is initial dataset rendering, not complex business operations. Every
              strategy downloads and stores all records.
            </li>
            <li>
              JavaScript timings do not establish exact display of specific pixels. No complete
              scrolling-performance or memory-consumption comparison is performed.
            </li>
            <li>
              Virtualization assumes fixed-height rows. Browser APIs, timer precision and observer
              delivery can limit available measurements.
            </li>
            <li>
              Results depend on browser, hardware and run conditions; they do not automatically
              generalize to production applications.
            </li>
          </ul>
        </ArticleSection>
        <ArticleSection id="further-reading" number="08" title="Further reading">
          <p>
            Official sources for the concepts above. Follow implementation-specific definitions in
            this lab when interpreting its results.
          </p>
          <ReferenceLinks />
          <div class="flex flex-wrap gap-4 pt-3">
            <RouterLink to="/baseline" class="rounded-sm font-medium focus-ring"
              >Try the experiments →</RouterLink
            ><RouterLink to="/comparison" class="rounded-sm font-medium focus-ring"
              >Compare your measurements →</RouterLink
            >
          </div>
        </ArticleSection>
      </article>
    </div>
  </div>
</template>
