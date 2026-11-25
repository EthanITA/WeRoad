<script lang="ts" setup>
const search = $search()
</script>

<template>
  <section class="flex flex-col gap-3">
    <SearchFilterChips :filter="search.filter" />
    <SearchRelaxNotice :steps="search.relaxed" />
    <p v-if="search.status === 'failed'" role="alert" class="text-sm text-red-700">
      The search failed, so the list below is out of date.
    </p>
    <p class="text-sm text-slate-500">{{ search.results.length }} trips</p>
    <SearchTripCard v-for="trip in search.results" :key="trip.id" :trip="trip" :tours="trip.tours" />
  </section>
</template>
