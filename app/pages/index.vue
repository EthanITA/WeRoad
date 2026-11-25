<script lang="ts" setup>
const search = $search()
const { weroadUrl } = useRuntimeConfig().public

onMounted(() => search.search({}))
</script>

<template>
  <main>
    <iframe :src="weroadUrl" title="WeRoad" class="fixed inset-0 size-full border-0" />
    <AssistantPanel v-show="search.panel !== 'closed'" />
    <AssistantLauncher />
  </main>
</template>
