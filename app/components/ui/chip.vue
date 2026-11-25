<script lang="ts" setup>
const { state = "set" } = defineProps<{ state?: "set" | "cleared"; mode?: "rank" | "filter" }>()
</script>

<template>
  <li class="chip" :data-state="state" :data-mode="mode"><slot /></li>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.chip {
  @apply rounded-full px-2.5 py-0.5 text-xs;
}

.chip[data-state="set"] {
  @apply bg-slate-100 text-slate-700;
}

.chip[data-mode="filter"] {
  @apply bg-amber-100 text-amber-900;
}

.chip[data-mode="rank"] {
  @apply bg-sky-100 text-sky-900;
}

.chip[data-state="cleared"] {
  @apply border border-dashed border-slate-300 text-slate-400 line-through;
}
</style>
