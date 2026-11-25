<script lang="ts" setup>
defineProps<{ tone?: "ai" }>()
</script>

<template>
  <div class="skeleton" :data-tone="tone" aria-hidden="true" />
</template>

<style scoped>
@reference "~/assets/css/main.css";

.skeleton {
  @apply relative overflow-hidden rounded-md bg-gray-200 after:absolute after:inset-0 after:w-4/5 after:animate-shimmer after:bg-linear-to-r after:from-transparent after:via-gray-100 after:to-transparent motion-reduce:after:animate-none;
}
.skeleton[data-tone="ai"] {
  @apply bg-highlights-100 after:via-highlights-50;
}
</style>
