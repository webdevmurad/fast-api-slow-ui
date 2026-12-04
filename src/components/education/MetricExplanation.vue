<script setup lang="ts">
const metrics = [
  {
    name: 'Network Duration',
    how: 'The current request’s matched PerformanceResourceTiming.duration.',
    meaning:
      'Inspect resource loading, not backend processing alone. Missing or ambiguous entries are N/A; browser buffering, restrictions and reused connections affect interpretation.',
  },
  {
    name: 'Fetch & Body Read Duration',
    how: 'performance.now() from fetch start until response.text() completes.',
    meaning:
      'Includes fetching, body reading and scheduling overhead. Excludes explicit JSON.parse; it overlaps Network and must not be added after it.',
  },
  {
    name: 'JSON Parsing Duration',
    how: 'performance.now() immediately before and after synchronous JSON.parse(text).',
    meaning:
      'The parsing cost of this implementation. It excludes transport and subsequent Vue work; timer precision and runtime conditions affect small values.',
  },
  {
    name: 'DOM Update Duration',
    how: 'From reactive-state assignment through nextTick and initial virtual-window readiness.',
    meaning:
      'Includes scheduling and the relevant DOM patch. It is not exact Vue renderer CPU time and does not guarantee paint completion.',
  },
  {
    name: 'Time to DOM Ready',
    how: 'Fetch start to initial DOM ready, including gaps between measured stages.',
    meaning:
      'A directly measured end-to-DOM interval, not exact time to visible pixels. Removal of the previous table happens before timing.',
  },
  {
    name: 'Estimated Render Opportunity ≈',
    how: 'Fetch start to the second requestAnimationFrame callback after DOM ready.',
    meaning:
      'An approximate frame opportunity, not guaranteed display of particular pixels. Hidden documents, unavailable callbacks or a 250 ms waiting deadline make it N/A.',
  },
  {
    name: 'Received Records',
    how: 'The complete parsed array’s length.',
    meaning:
      'Normally 5,000 for every strategy. A record is not a DOM node; downloading less is not what these experiments compare.',
  },
  {
    name: 'Rendered Rows',
    how: 'Count of initial data rows after the DOM patch, excluding headers and spacers.',
    meaning:
      'A saved structural count, not all DOM nodes. Current rendered rows is separate and may change with pagination or scrolling without rewriting the initial result.',
  },
  {
    name: 'Long Task Count',
    how: 'PerformanceObserver entries of at least 50 ms overlapping the measured interval.',
    meaning:
      'A supported collection with no qualifying tasks reports zero; unsupported or incomplete collection is N/A. Zero does not prove ideal responsiveness.',
  },
  {
    name: 'Total Long Task Duration',
    how: 'Sum of full durations of the qualifying overlapping tasks.',
    meaning:
      'Not Total Blocking Time. Partially overlapping tasks count in full, so totals can exceed the interval; other application or browser work may contribute.',
  },
  {
    name: 'Longest Task Duration',
    how: 'Maximum full duration among those same observed tasks.',
    meaning:
      'Highlights the longest observed stall, not necessarily Vue work. Zero means no qualifying task in a supported, finalized collection.',
  },
]
</script>
<template>
  <dl class="space-y-3" aria-label="Metric definitions">
    <div v-for="metric in metrics" :key="metric.name" class="rounded-xl border bg-surface p-4">
      <dt class="font-semibold text-foreground">{{ metric.name }}</dt>
      <dd class="mt-2 text-xs leading-6">
        <span class="font-medium text-foreground">Measured:</span> {{ metric.how }}
      </dd>
      <dd class="mt-1 text-xs leading-6">
        <span class="font-medium text-foreground">Interpretation & limits:</span>
        {{ metric.meaning }}
      </dd>
    </div>
  </dl>
</template>
