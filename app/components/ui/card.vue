<script lang="ts" setup>
const {
  as = "div",
  tone = "white",
  pad = "none",
} = defineProps<{
  as?: "div" | "article" | "section"
  tone?: "white" | "sunken" | "ai"
  pad?: "none" | "sm" | "md"
}>()
</script>

<template>
  <component :is="as" class="card" :data-tone="tone" :data-pad="pad"><slot /></component>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.card {
  @apply rounded-xl border border-gray-300 bg-white;
}
.card[data-tone="sunken"] {
  @apply bg-gray-100;
}
.card[data-tone="ai"] {
  @apply border-highlights-200 bg-highlights-50;
}
.card[data-pad="sm"] {
  @apply p-3;
}
.card[data-pad="md"] {
  @apply p-4;
}
</style>
