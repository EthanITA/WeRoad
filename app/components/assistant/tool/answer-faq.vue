<script lang="ts" setup>
import type { AssistantTools } from "#shared/assistant"

defineProps<{ faq: AssistantTools["answer_faq"] }>()
</script>

<template>
  <UiCard class="flex flex-col gap-1">
    <h4 class="text-xs font-medium text-slate-500">From the FAQ</h4>
    <a :href="faq.url" target="_blank" rel="noopener" class="text-sm font-medium text-sky-700 underline">
      {{ faq.title }}
    </a>
  </UiCard>
</template>
