<script setup lang="ts">
import ExperimentLayout from '@/components/experiments/ExperimentLayout.vue'
</script>

<template>
  <ExperimentLayout
    title="Baseline"
    number="01"
    description="Render all 5,000 orders with a standard Vue v-for loop. The starting point for exploring the cost of a full DOM update."
  />
</template>
