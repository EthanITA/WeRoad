<script lang="ts" setup>
defineProps<{ text: string }>()
</script>

<template>
  <div class="prose prose-sm max-w-none prose-slate">
    <Markdown :value="text" />
  </div>
</template>
