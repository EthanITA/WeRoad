<script lang="ts" setup>
const search = $search()
</script>

<template>
  <UiCard id="assistant-panel" variant="raised" class="panel" :data-size="search.panel" aria-label="Trip assistant">
    <div class="panel-actions">
      <UiButton v-if="search.panel === 'expanded'" @click="search.panel = 'open'">Collapse</UiButton>
      <UiButton v-else @click="search.panel = 'expanded'">Expand</UiButton>
      <UiButton @click="search.panel = 'closed'">Close</UiButton>
    </div>
    <div class="panel-body">
      <AssistantChat class="panel-chat" />
      <SearchResults class="panel-results" />
    </div>
  </UiCard>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.panel {
  @apply fixed right-6 bottom-20 flex h-2/3 w-96 flex-col gap-3 overflow-y-auto;
}

.panel[data-size="expanded"] {
  @apply top-6 left-6 h-auto w-auto;
}

.panel-actions {
  @apply flex justify-end gap-2;
}

.panel-body {
  @apply flex flex-col gap-6;
}

.panel[data-size="expanded"] .panel-body {
  @apply grid lg:grid-cols-3;
}

.panel[data-size="expanded"] .panel-chat {
  @apply self-start lg:order-last;
}

.panel[data-size="expanded"] .panel-results {
  @apply lg:col-span-2;
}
</style>
