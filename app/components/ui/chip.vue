<script lang="ts" setup>
const {
  state = "idle",
  size = "sm",
  removable = false,
  fresh = false,
} = defineProps<{
  state?: "idle" | "selected" | "rank" | "cleared"
  size?: "sm" | "md"
  removable?: boolean
  fresh?: boolean
}>()

const emit = defineEmits<{ remove: [] }>()
</script>

<template>
  <span class="chip" :data-state="state" :data-size="size" :data-fresh="fresh">
    <UiIcon v-if="state === 'rank'" name="swap-vertical" size="sm" class="text-gray-500" />
    <slot />
    <button v-if="removable" type="button" class="chip-remove" aria-label="Remove this filter" @click="emit('remove')">
      <UiIcon name="close" size="sm" />
    </button>
  </span>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.chip {
  @apply inline-flex min-h-9 items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-sm font-medium whitespace-nowrap text-gray-800;
  transition:
    border-color var(--duration-hover),
    background-color var(--duration-hover),
    box-shadow 1.2s;
}
.chip[data-size="md"] {
  @apply min-h-11 gap-2 px-4 py-1.5 text-base;
}
.chip[data-state="selected"] {
  @apply border-gray-900 bg-gray-50 text-gray-900;
}
.chip[data-state="cleared"] {
  @apply border-dashed bg-transparent text-gray-400 line-through;
}
.chip[data-fresh="true"] {
  @apply ring-2 ring-highlights-300;
  transition-duration: var(--duration-hover), var(--duration-hover), 0s;
}
.chip-remove {
  @apply -mr-1.5 grid size-6 cursor-pointer place-items-center rounded-sm transition-colors duration-(--duration-hover) hover:bg-gray-300;
}
</style>
