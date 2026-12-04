import { createRouter, createWebHashHistory } from 'vue-router'
import BaselineView from '@/experiments/baseline/BaselineView.vue'
import PaginationView from '@/experiments/pagination/PaginationView.vue'
import VirtualizationView from '@/experiments/virtualization/VirtualizationView.vue'
import ComparisonView from '@/comparison/ComparisonView.vue'

export default createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/comparison', name: 'comparison', component: ComparisonView },
    { path: '/', redirect: '/baseline' },
    { path: '/baseline', name: 'baseline', component: BaselineView },
    { path: '/pagination', name: 'pagination', component: PaginationView },
    { path: '/virtualization', name: 'virtualization', component: VirtualizationView },
  ],
})
