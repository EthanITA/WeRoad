<script lang="ts" setup>
import type { IconName } from "./icon.vue"

const { tone = "sand", icon = "information-outline" } = defineProps<{
  tone?: "sand" | "warning" | "error"
  title?: string
  icon?: IconName
}>()
</script>

<template>
  <aside class="notice" :data-tone="tone">
    <UiIcon :name="icon" />
    <p v-if="title" class="notice-title">{{ title }}</p>
    <div v-if="$slots.default" class="notice-body"><slot /></div>
    <div v-if="$slots.action" class="notice-action"><slot name="action" /></div>
  </aside>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.notice {
  @apply grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-1 rounded-lg border px-4 py-3 text-sm;
}
.notice-title {
  @apply font-semibold;
}
.notice-body,
.notice-action {
  @apply col-start-2;
}
.notice-action {
  @apply mt-1.5 justify-self-start;
}
.notice[data-tone="sand"] {
  @apply border-sand-300 bg-sand-100 text-gray-700;
}
.notice[data-tone="sand"] .notice-title {
  @apply text-gray-800;
}
.notice[data-tone="sand"] > .icon {
  @apply text-secondary;
}
.notice[data-tone="warning"] {
  @apply border-warning-200 bg-warning-50 text-warning-800;
}
.notice[data-tone="error"] {
  @apply border-error-200 bg-error-50 text-error-800;
}
</style>
