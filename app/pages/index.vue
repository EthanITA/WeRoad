<script lang="ts" setup>
const search = $search()
const { weroadUrl } = useRuntimeConfig().public

provide(tripTarget, "weroad")

const BACK = { expanded: "open", open: "closed", closed: "closed" } as const

const back = (): void => {
  search.panel = BACK[search.panel]
}

onMounted(() => search.search({}))
</script>

<template>
  <main @keydown.esc="back">
    <iframe :src="weroadUrl" name="weroad" title="WeRoad" class="fixed inset-0 size-full border-0" />
    <Transition name="scrim">
      <div v-if="search.panel === 'expanded'" class="scrim" @click="search.panel = 'open'" />
    </Transition>
    <Transition name="panel">
      <AssistantPanel v-show="search.panel !== 'closed'" />
    </Transition>
    <Transition name="launcher">
      <AssistantLauncher v-if="search.panel === 'closed'" />
    </Transition>
  </main>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.scrim {
  @apply fixed inset-0 z-40 bg-scrim;
}
</style>
