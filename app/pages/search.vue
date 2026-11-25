<script lang="ts" setup>
const search = $search()
const route = useRoute()

onMounted(async () => {
  if (import.meta.dev && "fixture" in route.query) {
    const { assistantTurn, userMessage } = await import("~/fixtures/assistant-turn")
    search.turns.push({ role: "user", text: userMessage })
    search.apply(assistantTurn)
    return
  }
  await search.search({})
})
</script>

<template>
  <main class="mx-auto flex max-w-6xl flex-col gap-6 p-6">
    <h1 class="text-2xl font-semibold text-slate-900">WeRoad trip search</h1>
    <SearchBar />
    <div class="grid gap-6 lg:grid-cols-3">
      <SearchResults class="lg:col-span-2" />
      <AssistantChat class="self-start" />
    </div>
  </main>
</template>
