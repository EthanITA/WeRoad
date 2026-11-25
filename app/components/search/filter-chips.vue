<script lang="ts" setup>
import type { SearchFilter } from "#shared/search"

const { filter = {}, cleared = [] } = defineProps<{ filter?: SearchFilter; cleared?: (keyof SearchFilter)[] }>()

const set = computed(() => Chips.of(filter))
const gone = computed(() => Chips.cleared(cleared))
</script>

<template>
  <ul class="flex flex-wrap gap-1.5">
    <li
      v-for="chip in set"
      :key="`${chip.key}-${chip.label}`"
      :data-mode="chip.mode"
      data-state="set"
      class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700 data-[mode=filter]:bg-amber-100 data-[mode=filter]:text-amber-900 data-[mode=rank]:bg-sky-100 data-[mode=rank]:text-sky-900"
    >
      {{ chip.label }}
    </li>
    <li
      v-for="chip in gone"
      :key="`cleared-${chip.key}`"
      data-state="cleared"
      class="rounded-full border border-dashed border-slate-300 px-2.5 py-0.5 text-xs text-slate-400 line-through"
    >
      {{ chip.label }}
    </li>
  </ul>
</template>
