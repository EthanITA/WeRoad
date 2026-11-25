<script lang="ts" setup>
import type { SearchPatch } from "#shared/search"

defineProps<{ patch: SearchPatch }>()
</script>

<template>
  <UiCard class="flex flex-col gap-1.5">
    <h4 class="text-xs font-medium text-slate-500">Search updated</h4>
    <SearchFilterChips :filter="patch.set" :cleared="patch.clear" />
  </UiCard>
</template>
