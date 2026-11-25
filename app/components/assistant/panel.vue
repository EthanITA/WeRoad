<script lang="ts" setup>
const search = $search()
const chat = useTemplateRef("chat")

const expanded = computed(() => search.panel === "expanded")
const answered = computed(() => search.turns.some(({ role }) => role === "assistant"))

watch(
  () => search.panel,
  (now, before) => {
    if (before === "closed" && now === "open") nextTick(() => chat.value?.focus())
  },
)

const resize = (): void => {
  search.panel = expanded.value ? "open" : "expanded"
}
</script>

<template>
  <section id="assistant-panel" class="panel" role="dialog" aria-label="Trip assistant" :data-size="search.panel">
    <div class="panel-results" :inert="!expanded">
      <h2 class="typo-heading">Trips for your search</h2>
      <SearchBar />
      <SearchFilterChips :filter="search.filter" removable :fresh="search.fresh" @remove="search.removeChip" />
      <SearchResults />
    </div>
    <AssistantChat ref="chat" class="panel-chat">
      <template #actions>
        <UiButton
          variant="ghost"
          size="sm"
          square
          :aria-label="expanded ? 'Back to the small panel' : 'Open the trips beside the chat'"
          @click="resize"
        >
          <UiIcon :name="expanded ? 'arrow-collapse' : 'arrow-expand'" />
        </UiButton>
        <UiButton variant="ghost" size="sm" square aria-label="Close the assistant" @click="search.panel = 'closed'">
          <UiIcon name="close" />
        </UiButton>
      </template>
      <template #above-composer>
        <Transition name="bubble">
          <div v-if="search.panel === 'open' && answered" class="panel-peek">
            <p class="typo-small">
              <strong>{{ search.results.length }}</strong> {{ Format.plural(search.results.length, "trip") }},
              {{ search.departures }} {{ Format.plural(search.departures, "departure") }}
            </p>
            <UiButton variant="suggestion" size="sm" @click="search.panel = 'expanded'">
              See them all<UiIcon name="arrow-expand" size="sm" />
            </UiButton>
          </div>
        </Transition>
      </template>
    </AssistantChat>
  </section>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.panel {
  @apply fixed right-5 bottom-5 z-50 flex h-[min(40rem,calc(100%-2.5rem))] w-[min(25.5rem,calc(100%-2.5rem))] origin-bottom-right overflow-hidden rounded-2xl border border-gray-300 bg-white shadow-panel transition-[width,height] duration-(--duration-move) ease-enter motion-reduce:transition-none;
}
.panel[data-size="expanded"] {
  @apply h-[calc(100%-2.5rem)] w-[min(78rem,calc(100%-2.5rem))] max-lg:flex-col;
}
.panel .panel-chat {
  @apply h-full w-[min(25.5rem,100%)] flex-none rounded-none border-0;
}
.panel-results {
  @apply flex min-w-0 flex-1 translate-x-6 flex-col gap-4 overflow-y-auto overscroll-contain border-r border-gray-200 bg-white p-6 opacity-0 transition-[opacity,translate] duration-(--duration-exit) ease-enter;
}
.panel[data-size="open"] .panel-results {
  @apply invisible flex-none basis-0 border-0 px-0;
}
.panel[data-size="expanded"] .panel-results {
  @apply translate-x-0 opacity-100 delay-(--stagger-part) duration-(--duration-enter) max-lg:border-r-0 max-lg:border-b;
}
.panel-peek {
  @apply mx-4 flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white py-2 pr-2 pl-3;
}
.panel[data-size="expanded"] .panel-chat {
  @apply max-lg:h-[45%] max-lg:w-full;
}
</style>
