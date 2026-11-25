<script lang="ts" setup>
import type { Tour } from "#shared/search"

const { tour } = defineProps<{ tour: Tour }>()

const badge = computed(() => Format.status(tour.salesStatus))
</script>

<template>
  <li class="departure">
    <span class="departure-dates">{{ Format.range(tour.startingDate, tour.endingDate) }}</span>
    <span class="departure-price">
      {{ Format.price(tour.priceEur) }}
      <span v-if="tour.basePriceEur && tour.basePriceEur > tour.priceEur" class="departure-base">
        {{ Format.price(tour.basePriceEur) }}
      </span>
    </span>
    <span class="flex flex-wrap items-center gap-1.5">
      <UiBadge v-if="badge" :tone="badge.tone" :icon="badge.icon">{{ badge.label }}</UiBadge>
      <span class="departure-seats" :data-hot="tour.salesStatus === 'ALMOST_FULL'">
        {{ tour.seatsLeft }} {{ Format.plural(tour.seatsLeft, "seat") }} left
      </span>
    </span>
  </li>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.departure {
  @apply grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 border-t border-gray-200 py-2.5;
}
.departure-dates {
  @apply text-sm font-medium text-gray-800 tabular-nums;
}
.departure-price {
  @apply row-span-2 grid justify-items-end text-base/5.5 font-bold text-secondary tabular-nums;
}
.departure-base {
  @apply text-xs font-normal text-gray-500 line-through;
}
.departure-seats {
  @apply text-xs text-gray-500;
}
.departure-seats[data-hot="true"] {
  @apply font-medium text-primary-600;
}
</style>
