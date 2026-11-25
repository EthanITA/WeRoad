<script lang="ts" setup>
import type { ChatTurn } from "~/stores/search"

defineProps<{ turn: ChatTurn; streaming?: boolean }>()
</script>

<template>
  <Transition v-if="turn.role === 'user'" name="bubble" appear>
    <UiBubble role="user">{{ turn.text }}</UiBubble>
  </Transition>
  <TransitionGroup v-else tag="div" name="bubble" appear class="flex flex-col gap-2" data-role="assistant">
    <template v-for="(part, index) in turn.parts" :key="`part-${index}`">
      <AssistantToolUpdateSearch v-if="part.tool === 'update_search'" :patch="part" />
      <AssistantToolAnswerFaq v-else :faq="part" />
    </template>
    <SearchRelaxNotice v-if="turn.relaxed.length" key="relaxed" :steps="turn.relaxed" />
    <AssistantReply v-if="turn.reply" key="reply" :text="turn.reply" :streaming="streaming" />
  </TransitionGroup>
</template>
