<script lang="ts" setup>
const { id } = defineProps<{ id: string }>()

const search = $search()
const found = computed(() => search.bookable.get(id))
const badge = computed(() => found.value && Format.status(found.value.tour.salesStatus))
const initials = computed(() =>
  found.value?.trip.destinationLabel
    .split(/\s+/)
    .filter((word) => /^\p{L}/u.test(word))
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join(""),
)
</script>

<template>
  <button v-if="found" type="button" class="tour-card" @click="search.reveal(found.trip.id)">
    <span class="tour-tile" aria-hidden="true">{{ initials }}</span>
    <span class="truncate text-sm font-semibold">{{ found.trip.destinationLabel }}</span>
    <span class="row-span-2 font-bold text-secondary tabular-nums">{{ Format.price(found.tour.priceEur) }}</span>
    <span class="flex items-center gap-1.5 typo-label">
      {{ Format.range(found.tour.startingDate, found.tour.endingDate) }}
      <UiBadge v-if="badge" :tone="badge.tone">{{ badge.label }}</UiBadge>
    </span>
  </button>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.tour-card {
  @apply grid w-full cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-0.5 rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-left transition-colors duration-(--duration-hover) hover:border-gray-400 active:scale-98 motion-reduce:active:scale-100;
}
.tour-tile {
  @apply row-span-2 grid size-11 place-items-center rounded-lg bg-sand-200 text-sm font-bold text-sand-900;
}
</style>
