<script lang="ts" setup>
import type { IconName } from "./icon.vue"

const { tone = "secondary" } = defineProps<{
  tone?: "secondary" | "neutral" | "success" | "hot" | "dark"
  icon?: IconName
}>()
</script>

<template>
  <span class="badge" :data-tone="tone"><UiIcon v-if="icon" :name="icon" size="xs" /><slot /></span>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.badge {
  @apply inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs/4 font-bold whitespace-nowrap;
}
.badge[data-tone="secondary"] {
  @apply bg-secondary-50 text-secondary-hover;
}
.badge[data-tone="neutral"] {
  @apply bg-gray-100 text-gray-600;
}
.badge[data-tone="success"] {
  @apply bg-success-50 text-success-800;
}
.badge[data-tone="hot"] {
  @apply bg-primary-50 text-primary-700;
}
.badge[data-tone="dark"] {
  @apply rounded-l-none rounded-r-md bg-gray-900 px-2.5 py-1 font-semibold text-white;
}
</style>
