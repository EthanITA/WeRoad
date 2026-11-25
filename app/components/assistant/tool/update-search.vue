<script lang="ts" setup>
import type { SearchPatch } from "#shared/search"

defineProps<{ patch: SearchPatch }>()
</script>

<template>
  <UiCard tone="ai" pad="sm" class="flex flex-col gap-2">
    <p class="flex items-center gap-1.5 typo-eyebrow">
      <UiIcon name="creation-outline" size="sm" class="text-highlights" />Search updated
    </p>
    <SearchFilterChips :filter="patch.set" :cleared="patch.clear" />
  </UiCard>
</template>
