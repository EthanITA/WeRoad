<script lang="ts" setup>
import type { Trip } from "#shared/search"

const { trip } = defineProps<{ trip: Trip }>()

const search = $search()
const target = inject(tripTarget, "_blank")
const card = useTemplateRef("card")
const all = ref(false)

const shown = computed(() => (all.value ? trip.tours : trip.tours.slice(0, 3)))
const cheapest = computed(() => trip.tours.reduce((low, tour) => (tour.priceEur < low.priceEur ? tour : low)))
const was = computed(() => {
  const { priceEur, basePriceEur } = cheapest.value
  return basePriceEur && basePriceEur > priceEur ? basePriceEur : undefined
})
const hot = computed(() => shown.value.some(({ salesStatus }) => salesStatus === "ALMOST_FULL"))
const flashing = computed(() => search.flash === trip.id)

const follow = (): void => {
  if (search.panel === "expanded") search.panel = "open"
}

watch(flashing, (on) => {
  if (on) card.value?.scrollIntoView({ behavior: scrollBehavior(), block: "center" })
})
</script>

<template>
  <article :id="`trip-${trip.id}`" ref="card" class="trip-card" :data-flash="flashing">
    <header class="trip-head">
      <p class="flex items-center gap-1.5 typo-eyebrow">
        <UiIcon name="map-marker-outline" size="sm" />{{ trip.destination }}, {{ trip.continent }}
      </p>
      <h3 class="trip-name">
        <UiLink :href="trip.url" :target="target" tone="quiet" @click="follow">{{ trip.destinationLabel }}</UiLink>
      </h3>
      <UiBadge v-if="hot" tone="dark" icon="fire" class="trip-flag">Last seats</UiBadge>
    </header>
    <div class="trip-body">
      <p class="line-clamp-2 min-h-10 typo-meta">{{ trip.title }}</p>
      <p class="flex items-center justify-between gap-3 typo-meta">
        <span>
          {{ trip.numberOfDays }} days, {{ trip.tours.length }} {{ Format.plural(trip.tours.length, "departure") }}
        </span>
        <span v-if="trip.rating" class="flex items-center gap-1 font-semibold text-gray-800">
          <UiIcon name="star" size="sm" class="text-secondary" />{{ Format.score(trip.rating.value) }}
          <span class="font-normal text-gray-500">({{ Format.count(trip.rating.count) }})</span>
        </span>
      </p>
      <ul class="flex flex-col">
        <SearchDeparture v-for="tour in shown" :key="tour.id" :tour="tour" />
      </ul>
    </div>
    <div v-if="trip.tours.length > 3" class="px-4 pb-3">
      <UiButton variant="outline" size="sm" block :aria-expanded="all" @click="all = !all">
        <UiIcon name="calendar-month-outline" size="sm" />
        {{ all ? "Show the first 3" : `See all ${trip.tours.length} departures` }}
      </UiButton>
    </div>
    <footer class="trip-foot">
      <p class="grid">
        <span class="typo-label">From</span>
        <span class="typo-price">{{ Format.price(cheapest.priceEur) }}</span>
        <span v-if="was" class="trip-was">
          <s>{{ Format.price(was) }}</s>
          <UiBadge tone="secondary">{{ Format.discount(cheapest.priceEur, was) }}</UiBadge>
        </span>
      </p>
      <UiButton :href="trip.url" :target="target" @click="follow">See trip</UiButton>
    </footer>
  </article>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.trip-card {
  @apply flex flex-col overflow-hidden rounded-xl border border-gray-300 bg-white transition-shadow duration-(--duration-hover);
}
.trip-card[data-flash="true"] {
  @apply ring-2 ring-highlights-300;
}
.trip-head {
  @apply relative flex flex-col gap-1 border-b border-sand-300 bg-sand-100 px-4 pt-4 pb-3.5;
}
.trip-name {
  @apply text-xl/6 font-bold text-gray-900;
  font-variation-settings: "GRAD" 120, "opsz" 18;
}
.trip-flag {
  @apply absolute top-4 right-0 rounded-l-md rounded-r-none;
}
.trip-body {
  @apply flex flex-col gap-3 px-4 pt-3.5;
}
.trip-foot {
  @apply flex items-end justify-between gap-3 border-t border-gray-200 px-4 py-3.5;
}
.trip-was {
  @apply flex items-center gap-2 text-sm text-gray-600;
}
</style>
