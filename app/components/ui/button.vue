<script lang="ts" setup>
const { type = "button" } = defineProps<{ type?: "button" | "submit" }>()
</script>

<template>
  <button :type="type" class="button"><slot /></button>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.button {
  @apply rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50;
}
</style>
