<script lang="ts" setup>
const { tone = "accent" } = defineProps<{ href: string; tone?: "accent" | "quiet" }>()
</script>

<template>
  <a :href="href" target="_blank" rel="noopener" class="link" :data-tone="tone"><slot /></a>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.link {
  @apply cursor-pointer hover:underline;
}
.link[data-tone="accent"] {
  @apply font-medium text-secondary hover:text-secondary-hover;
}
</style>
