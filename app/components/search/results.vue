<script lang="ts" setup>
const search = $search()
</script>

<template>
  <section class="flex flex-col gap-3">
    <SearchFilterChips :filter="search.filter" />
    <SearchRelaxNotice :steps="search.relaxed" />
    <UiNotice v-if="search.status === 'failed'" as="p" tone="error" role="alert">
      The search failed, so the list below is out of date.
    </UiNotice>
    <p class="text-sm text-slate-500">{{ search.results.length }} trips</p>
    <SearchTripCard v-for="trip in search.results" :key="trip.id" :trip="trip" :tours="trip.tours" />
  </section>
</template>
