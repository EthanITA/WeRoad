<script lang="ts" setup>
const model = defineModel<string>({ required: true })
</script>

<template>
  <input v-model="model" class="input" />
</template>

<style scoped>
@reference "~/assets/css/main.css";

.input {
  @apply h-11 min-w-0 rounded-md border border-gray-300 bg-white px-3 text-base text-gray-800 transition-colors duration-(--duration-hover) placeholder:text-gray-400 hover:border-gray-400 focus-visible:border-gray-900 focus-visible:bg-gray-50 focus-visible:outline-none;
}
</style>
