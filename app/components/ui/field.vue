<script lang="ts" setup>
defineProps<{ label: string; type?: "search" | "date"; placeholder?: string }>()

const model = defineModel<string>({ required: true })
</script>

<template>
  <label class="field">
    {{ label }}
    <UiInput v-model="model" :type="type" :placeholder="placeholder" />
  </label>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.field {
  @apply flex flex-col gap-1 text-xs text-slate-500;
}
</style>
