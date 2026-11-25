<script lang="ts" setup>
const search = $search()
const input = useTemplateRef("input")
const message = ref("")

const asking = computed(() => search.chat === "asking")
const placeholder = computed(() =>
  search.turns.length ? "Refine your search" : "Japan in March, under 2000 euros, culture",
)

const send = (): void => {
  const text = message.value.trim()
  if (!text || asking.value) return
  message.value = ""
  search.ask(text)
}

const enter = (event: KeyboardEvent): void => {
  if (event.shiftKey || event.isComposing) return
  event.preventDefault()
  send()
}

defineExpose({ focus: (): void => input.value?.focus({ preventScroll: true }) })
</script>

<template>
  <div>
    <UiInputBar class="min-w-0 flex-1" @submit.prevent="send">
      <textarea
        ref="input"
        v-model="message"
        rows="1"
        maxlength="800"
        aria-label="Message the assistant"
        :placeholder="placeholder"
        class="max-h-32 min-w-0 flex-1 resize-none bg-transparent py-2 pr-1 pl-2.5 text-base/tight outline-none field-sizing-content"
        @keydown.enter="enter"
      />
      <UiButton type="submit" square :disabled="asking || !message.trim()" aria-label="Send">
        <UiIcon name="arrow-forward" />
      </UiButton>
    </UiInputBar>
    <UiButton variant="control" square aria-label="Start a new chat" @click="search.resetChat()">
      <UiIcon name="refresh" />
    </UiButton>
  </div>
</template>
