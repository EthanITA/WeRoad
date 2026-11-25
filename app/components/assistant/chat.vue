<script lang="ts" setup>
const search = $search()
const scroller = useTemplateRef("scroller")
const composer = useTemplateRef("composer")

const bottom = (behavior: ScrollBehavior): void => {
  nextTick(() => scroller.value?.scrollTo({ top: scroller.value.scrollHeight, behavior }))
}

const growth = computed(() => {
  const last = search.turns.at(-1)
  return last?.role === "assistant" ? `${last.parts.length}:${last.relaxed.length}:${last.reply.length}` : ""
})

const follow = (behavior: ScrollBehavior): void => {
  const box = scroller.value
  if (box && box.scrollHeight - box.scrollTop - box.clientHeight <= 48) bottom(behavior)
}

watch(
  () => [search.turns.length, search.chat],
  () => (search.turns.at(-1)?.role === "user" ? bottom(scrollBehavior()) : follow(scrollBehavior())),
)

watch(growth, () => follow("instant"))

defineExpose({ focus: (): void => composer.value?.focus() })
</script>

<template>
  <section class="assistant" aria-label="Trip assistant">
    <header class="assistant-head">
      <h2 class="typo-title">Describe your ideal trip</h2>
      <UiIcon name="creation-outline" class="text-highlights" />
      <div v-if="$slots.actions" class="-my-1 -mr-2 ml-auto flex gap-0.5"><slot name="actions" /></div>
    </header>
    <div ref="scroller" class="assistant-scroll">
      <AssistantEmpty v-if="!search.turns.length" />
      <AssistantTurn
        v-for="(turn, index) in search.turns"
        :key="index"
        :turn="turn"
        :streaming="search.chat === 'streaming' && index === search.turns.length - 1"
      />
      <Transition name="bubble">
        <UiBubble v-if="search.chat === 'waiting'" loading>Working on your search</UiBubble>
      </Transition>
      <UiNotice
        v-if="search.chat === 'failed'"
        tone="error"
        icon="alert-circle-outline"
        title="I could not answer that."
        role="alert"
      >
        Your search is unchanged.
        <template #action>
          <UiButton variant="outline" size="sm" @click="search.askAgain()">
            <UiIcon name="refresh" size="sm" />Send it again
          </UiButton>
        </template>
      </UiNotice>
      <UiNotice
        v-else-if="search.chat === 'stopped'"
        tone="error"
        icon="alert-circle-outline"
        title="The answer stopped early."
        role="alert"
      >
        <template #action>
          <UiButton variant="outline" size="sm" @click="search.askAgain()">
            <UiIcon name="refresh" size="sm" />Send it again
          </UiButton>
        </template>
      </UiNotice>
    </div>
    <slot name="above-composer" />
    <AssistantComposer ref="composer" class="assistant-foot" />
  </section>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.assistant {
  @apply flex flex-col overflow-hidden rounded-xl border border-gray-300 bg-gray-100;
}
.assistant-head {
  @apply flex items-center gap-2 border-b border-gray-200 bg-white px-4 py-3;
}
.assistant-scroll {
  @apply flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4;
}
.assistant-foot {
  @apply flex items-center gap-2.5 px-4 pt-2 pb-4;
}
</style>
