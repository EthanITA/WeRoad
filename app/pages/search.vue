<script lang="ts" setup>
const search = $search()
const route = useRoute()
const chat = useTemplateRef("chat")

const filtered = computed(() => Chips.of(search.filter).length > 0)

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
  <div class="min-h-dvh bg-gray-100">
    <header class="sticky top-0 z-30 border-b border-gray-200 bg-white py-3.5">
      <div class="mx-auto max-w-page px-4">
        <h1 class="mb-3 typo-heading">WeRoad trip search</h1>
        <div class="flex flex-wrap items-center gap-3">
          <SearchBar class="max-w-184 min-w-0 flex-[1_1_28rem]" />
          <UiButton variant="ai" size="lg" class="ml-auto" @click="chat?.focus()">
            <UiIcon name="creation-outline" class="text-highlights" />Describe your trip
          </UiButton>
        </div>
        <div class="mt-3 flex min-h-9 flex-wrap items-center gap-2">
          <SearchFilterChips :filter="search.filter" removable :fresh="search.fresh" @remove="search.removeChip" />
          <p v-if="!filtered" class="typo-meta">No filters yet. Search above, or tell the assistant what you want.</p>
        </div>
      </div>
    </header>
    <main class="mx-auto grid max-w-page gap-6 px-4 pt-6 pb-12 lg:grid-cols-[minmax(0,1fr)_25.5rem] lg:items-start">
      <AssistantChat ref="chat" class="h-160 lg:sticky lg:top-46 lg:order-2" />
      <SearchResults />
    </main>
  </div>
</template>
