<script lang="ts" setup>
const { id } = defineProps<{ id: string }>()

const search = $search()
const found = computed(() => search.bookable.get(id))
</script>

<template>
  <SearchTripCard v-if="found" :trip="found.trip" :tours="[found.tour]" />
</template>
