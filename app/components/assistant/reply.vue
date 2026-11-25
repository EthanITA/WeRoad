<script lang="ts" setup>
defineProps<{ text: string }>()
</script>

<template>
  <UiProse>
    <Markdown :value="text" />
  </UiProse>
</template>
