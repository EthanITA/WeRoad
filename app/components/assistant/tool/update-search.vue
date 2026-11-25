<script lang="ts" setup>
import type { SearchPatch } from "#shared/search"

defineProps<{ patch: SearchPatch }>()
</script>

<template>
  <section class="flex flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-3">
    <h4 class="text-xs font-medium text-slate-500">Search updated</h4>
    <SearchFilterChips :filter="patch.set" :cleared="patch.clear" />
  </section>
</template>
