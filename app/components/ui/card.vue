<script lang="ts" setup>
const { as = "section", variant = "flat" } = defineProps<{
  as?: "article" | "section"
  variant?: "flat" | "raised" | "panel"
}>()
</script>

<template>
  <component :is="as" class="card" :data-variant="variant"><slot /></component>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.card {
  @apply border border-slate-200;
}

.card[data-variant="flat"] {
  @apply rounded-lg bg-white p-3;
}

.card[data-variant="raised"] {
  @apply rounded-xl bg-white p-4 shadow-sm;
}

.card[data-variant="panel"] {
  @apply rounded-2xl bg-slate-50 p-4;
}
</style>
