<script lang="ts" setup>
import type { ChatTurn } from "~/stores/search"

defineProps<{ turn: ChatTurn }>()
</script>

<template>
  <Transition v-if="turn.role === 'user'" name="bubble" appear>
    <UiBubble role="user">{{ turn.text }}</UiBubble>
  </Transition>
  <TransitionGroup v-else tag="div" name="bubble" appear class="flex flex-col gap-2" data-role="assistant">
    <template v-for="(part, index) in turn.parts" :key="`part-${index}`">
      <AssistantToolUpdateSearch v-if="part.tool === 'update_search'" :patch="part" :style="{ '--i': index }" />
      <AssistantToolAnswerFaq v-else :faq="part" :style="{ '--i': index }" />
    </template>
    <SearchRelaxNotice
      v-if="turn.relaxed.length"
      key="relaxed"
      :steps="turn.relaxed"
      :style="{ '--i': turn.parts.length }"
    />
    <AssistantReply key="reply" :text="turn.reply" :style="{ '--i': turn.parts.length + 1 }" />
  </TransitionGroup>
</template>
