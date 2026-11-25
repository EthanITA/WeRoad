<script lang="ts" setup>
import type { ChatTurn } from "~/stores/search"

defineProps<{ turn: ChatTurn }>()
</script>

<template>
  <p
    v-if="turn.role === 'user'"
    data-role="user"
    class="max-w-4/5 self-end rounded-2xl bg-slate-900 px-3 py-2 text-sm text-white"
  >
    {{ turn.text }}
  </p>
  <div v-else data-role="assistant" class="flex flex-col gap-2">
    <template v-for="(part, index) in turn.parts" :key="index">
      <AssistantToolUpdateSearch v-if="part.tool === 'update_search'" :patch="part" />
      <AssistantToolAnswerFaq v-else :faq="part" />
    </template>
    <SearchRelaxNotice :steps="turn.relaxed" />
    <AssistantReply :text="turn.reply" />
  </div>
</template>
