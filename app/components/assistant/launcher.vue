<script lang="ts" setup>
const search = $search()

const invite = ref(false)
const teaser = ref(false)
const at = ref(0)
const example = computed(() => suggestions[at.value] ?? suggestions[0])

let inviting: ReturnType<typeof setTimeout> | undefined
let teasing: ReturnType<typeof setTimeout> | undefined
let rotating: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  inviting = setTimeout(() => (invite.value = true), 1200)
  teasing = setTimeout(() => (teaser.value = true), 2600)
  rotating = setInterval(() => (at.value = (at.value + 1) % suggestions.length), 3500)
})

onBeforeUnmount(() => {
  clearTimeout(inviting)
  clearTimeout(teasing)
  clearInterval(rotating)
})

const tryExample = (): void => {
  search.open()
  search.ask(example.value)
}
</script>

<template>
  <div class="launcher-dock">
    <Transition name="bubble">
      <div v-if="teaser && !search.seen" class="teaser">
        <p class="typo-label">Not sure where to go?</p>
        <button type="button" class="teaser-try" @click="tryExample">
          <Transition name="fact" mode="out-in">
            <span :key="example">{{ example }}</span>
          </Transition>
          <UiIcon name="arrow-right" size="sm" />
        </button>
        <button type="button" class="teaser-close" aria-label="Hide this tip" @click="teaser = false">
          <UiIcon name="close" size="sm" />
        </button>
      </div>
    </Transition>
    <button
      type="button"
      class="launcher"
      :data-invite="invite"
      :data-seen="search.seen"
      aria-label="Open the trip assistant"
      aria-controls="assistant-panel"
      :aria-expanded="search.panel !== 'closed'"
      @click="search.open()"
    >
      <span class="launcher-halo" aria-hidden="true" />
      <UiIcon name="creation-outline" />
      <span class="launcher-label"><span><span>Describe your trip</span></span></span>
    </button>
  </div>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.launcher-dock {
  @apply fixed right-5 bottom-5 z-50 flex origin-bottom-right flex-col items-end gap-2.5;
}
.launcher {
  @apply relative inline-flex h-14 min-w-14 cursor-pointer items-center rounded-full bg-highlights px-4.5 text-base/none font-medium whitespace-nowrap text-white shadow-launcher hover:bg-highlights-600 active:scale-97 motion-reduce:active:scale-100;
  transition:
    background-color var(--duration-hover),
    scale var(--duration-press) var(--ease-enter);
}
.launcher .icon {
  @apply animate-launcher-twinkle motion-reduce:animate-none;
}
.launcher-halo {
  @apply pointer-events-none absolute inset-0 animate-launcher-ping rounded-full opacity-0 ring-2 ring-highlights-300 motion-reduce:animate-none;
}
.launcher[data-seen="true"] :is(.icon, .launcher-halo) {
  @apply animate-none;
}
.launcher-label {
  @apply grid grid-cols-[0fr] transition-[grid-template-columns] duration-(--duration-move) ease-enter motion-reduce:transition-none;
}
.launcher-label > span {
  @apply min-w-0 overflow-hidden;
}
.launcher-label > span > span {
  @apply block pl-2;
}
.launcher:is([data-invite="true"], :hover, :focus-visible) .launcher-label {
  @apply grid-cols-[1fr];
}
.teaser {
  @apply relative grid max-w-68 gap-0.5 rounded-xl rounded-br-sm border border-gray-300 bg-white py-2.5 pr-8 pl-3 shadow-launcher;
}
.teaser-try {
  @apply inline-flex cursor-pointer items-center gap-1 text-left text-sm font-medium text-secondary hover:text-secondary-hover hover:underline;
}
.teaser-close {
  @apply absolute top-1.5 right-1.5 grid size-6 cursor-pointer place-items-center rounded-sm text-gray-500 hover:bg-gray-100;
}
</style>
