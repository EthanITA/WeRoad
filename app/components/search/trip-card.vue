<script lang="ts" setup>
import type { Tour, Trip } from "#shared/search"

defineProps<{ trip: Trip; tours: Tour[] }>()
</script>

<template>
  <article class="my-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <h3 class="text-base font-semibold text-slate-900">
      <a :href="trip.url" target="_blank" rel="noopener" class="hover:underline">{{ trip.destinationLabel }}</a>
    </h3>
    <p class="line-clamp-2 text-sm text-slate-500">{{ trip.title }}</p>
    <p class="mt-1 text-xs text-slate-500">{{ trip.numberOfDays }} days, {{ trip.continent }}</p>
    <ul class="mt-3 flex flex-col gap-1">
      <li v-for="tour in tours" :key="tour.id" class="flex justify-between gap-3 text-sm text-slate-700">
        <span>{{ Format.range(tour.startingDate, tour.endingDate) }}</span>
        <span>{{ Format.price(tour.priceEur) }}, {{ tour.seatsLeft }} seats left</span>
      </li>
    </ul>
  </article>
</template>
