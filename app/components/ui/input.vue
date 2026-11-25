<script lang="ts" setup>
const model = defineModel<string>({ required: true })
</script>

<template>
  <input v-model="model" class="input" />
</template>

<style scoped>
@reference "~/assets/css/main.css";

.input {
  @apply rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900;
}
</style>
