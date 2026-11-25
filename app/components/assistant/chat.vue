<script lang="ts" setup>
const search = $search()

const message = ref("")

const send = async (): Promise<void> => {
  const text = message.value.trim()
  if (!text) return
  message.value = ""
  await search.ask(text)
}
</script>

<template>
  <section class="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
    <h2 class="text-sm font-semibold text-slate-900">Trip assistant</h2>
    <div class="flex flex-col gap-3">
      <p v-if="!search.turns.length" class="text-sm text-slate-500">
        Refine the search in your own words, or ask a question about a trip.
      </p>
      <AssistantTurn v-for="(turn, index) in search.turns" :key="index" :turn="turn" />
    </div>
    <form class="flex gap-2" @submit.prevent="send">
      <input
        v-model="message"
        type="text"
        aria-label="Message the assistant"
        placeholder="Only trips with a cooking class"
        class="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
      />
      <button
        type="submit"
        :disabled="search.status === 'loading'"
        class="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        Send
      </button>
    </form>
  </section>
</template>
