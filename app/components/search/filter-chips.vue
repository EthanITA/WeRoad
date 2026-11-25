<script lang="ts" setup>
import type { SearchFilter } from "#shared/search"

const { filter = {}, cleared = [] } = defineProps<{ filter?: SearchFilter; cleared?: (keyof SearchFilter)[] }>()

const set = computed(() => Chips.of(filter))
const gone = computed(() => Chips.cleared(cleared))
</script>

<template>
  <ul class="flex flex-wrap gap-1.5">
    <UiChip v-for="chip in set" :key="`${chip.key}-${chip.label}`" :mode="chip.mode">{{ chip.label }}</UiChip>
    <UiChip v-for="chip in gone" :key="`cleared-${chip.key}`" state="cleared">{{ chip.label }}</UiChip>
  </ul>
</template>
