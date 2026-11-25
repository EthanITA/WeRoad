<script lang="ts" setup>
const { role = "assistant", loading = false } = defineProps<{ role?: "user" | "assistant"; loading?: boolean }>()
</script>

<template>
  <div class="bubble" :data-role="role">
    <span v-if="loading" class="bubble-loading" role="status">
      <span><slot /></span>
      <span class="dots" aria-hidden="true"><span /><span /><span /></span>
    </span>
    <slot v-else />
  </div>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.bubble {
  @apply max-w-[85%] rounded-xl px-3 py-2.5 text-sm wrap-anywhere;
}
.bubble[data-role="user"] {
  @apply self-end bg-highlights whitespace-pre-line text-white;
}
.bubble[data-role="assistant"] {
  @apply self-start bg-gray-200 text-gray-800;
}
.bubble-loading {
  @apply flex items-center gap-2;
}
.dots {
  @apply inline-flex items-center gap-1;
}
.dots span {
  @apply size-1 animate-loading-dot rounded-full bg-gray-500 motion-reduce:animate-pulse;
}
.dots span:nth-child(2) {
  animation-delay: 0.2s;
}
.dots span:nth-child(3) {
  animation-delay: 0.4s;
}
</style>
