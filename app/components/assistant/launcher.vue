<script lang="ts" setup>
const search = $search()

const toggle = (): void => {
  search.panel = search.panel === "closed" ? "open" : "closed"
}
</script>

<template>
  <UiButton
    class="fixed right-6 bottom-6"
    aria-controls="assistant-panel"
    :aria-expanded="search.panel !== 'closed'"
    @click="toggle"
  >
    Trip assistant
  </UiButton>
</template>
