<script lang="ts" setup>
import type { AssistantTools } from "#shared/assistant"

defineProps<{ faq: AssistantTools["answer_faq"] }>()
</script>

<template>
  <UiCard pad="sm" class="grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-0.5">
    <UiIcon name="help-circle-outline" class="row-span-2 mt-0.5 text-secondary" />
    <p class="typo-label">From the help centre</p>
    <UiLink :href="faq.url" class="inline-flex items-center gap-1 text-sm">
      {{ faq.title }}<UiIcon name="open-in-new" size="sm" />
    </UiLink>
  </UiCard>
</template>
