<script lang="ts" setup>
defineProps<{ text: string; streaming?: boolean }>()
</script>

<template>
  <UiProse :data-streaming="streaming">
    <Markdown :value="text" />
  </UiProse>
</template>
