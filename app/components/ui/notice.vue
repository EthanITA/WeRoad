<script lang="ts" setup>
const { as = "aside" } = defineProps<{ tone: "warning" | "error"; title?: string; as?: "aside" | "p" }>()
</script>

<template>
  <component :is="as" class="notice" :data-tone="tone">
    <p v-if="title" class="notice-title">{{ title }}</p>
    <slot />
  </component>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.notice {
  @apply text-sm;
}

.notice[data-tone="warning"] {
  @apply rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900;
}

.notice[data-tone="error"] {
  @apply text-red-700;
}

.notice-title {
  @apply font-medium;
}

.notice :slotted(ul) {
  @apply mt-1 list-disc pl-5;
}
</style>
