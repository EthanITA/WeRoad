<script lang="ts" setup>
defineProps<{ label: string; type?: "text" | "search" | "date"; placeholder?: string }>()

const model = defineModel<string>({ required: true })
</script>

<template>
  <label class="field">
    <span class="field-label">{{ label }}</span>
    <input v-model="model" :type="type" :placeholder="placeholder" class="field-input" />
  </label>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.field {
  @apply flex h-14 min-w-0 flex-1 cursor-text flex-col justify-center gap-0.5 rounded-md px-4 transition-colors duration-(--duration-hover) focus-within:bg-gray-50 hover:bg-gray-50;
}
.field + .field {
  @apply rounded-l-none border-l border-gray-200;
}
.field-label {
  @apply text-sm/none text-gray-400;
}
.field-input {
  @apply w-full min-w-0 bg-transparent text-lg/tight text-gray-800 outline-none placeholder:text-gray-400;
}
</style>
