<script lang="ts" setup>
const search = $search()
</script>

<template>
  <section class="flex min-w-0 flex-col gap-4" aria-label="Results">
    <SearchRelaxNotice :steps="search.relaxed" />
    <UiNotice
      v-if="search.status === 'failed'"
      tone="error"
      icon="alert-circle-outline"
      title="The search did not go through."
      role="alert"
    >
      The trips below are from your last search.
      <template #action>
        <UiButton variant="outline" size="sm" @click="search.retry()"><UiIcon name="refresh" size="sm" />Try again</UiButton>
      </template>
    </UiNotice>
    <p class="font-medium text-gray-800 tabular-nums" aria-live="polite">
      <template v-if="search.status === 'booting'">Finding trips you can book</template>
      <template v-else>
        <Transition name="swap" mode="out-in">
          <span :key="search.results.length" class="inline-block">{{ search.results.length }}</span>
        </Transition>
        {{ Format.plural(search.results.length, "trip") }}, {{ search.departures }} bookable
        {{ Format.plural(search.departures, "departure") }}
      </template>
    </p>
    <div v-if="search.status === 'booting'" class="grid grid-cols-[repeat(auto-fill,minmax(18.5rem,1fr))] gap-4">
      <SearchSkeletonCard v-for="n in 4" :key="n" />
    </div>
    <UiEmpty v-else-if="!search.results.length" title="No trip can be booked for this search">
      Every departure here is full, closed or already gone. Clear the search to see all trips.
      <template #action>
        <UiButton variant="outline" size="sm" @click="search.search({})">Clear the search</UiButton>
      </template>
    </UiEmpty>
    <TransitionGroup
      v-else
      tag="div"
      name="card"
      appear
      class="relative grid grid-cols-[repeat(auto-fill,minmax(18.5rem,1fr))] items-start gap-4"
      @before-leave="pin"
    >
      <SearchTripCard v-for="(trip, index) in search.results" :key="trip.id" :trip="trip" :style="{ '--i': index }" />
    </TransitionGroup>
  </section>
</template>
