<template>
  <div class="prose-reply"><slot /></div>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.prose-reply,
.prose-reply :deep(.comark-content) {
  @apply flex flex-col gap-2;
}
.prose-reply :deep(:is(p, ul, ol)) {
  @apply max-w-[92%] self-start rounded-xl bg-gray-200 px-3 py-2.5 text-sm text-gray-800;
}
.prose-reply :deep(a) {
  @apply font-medium text-secondary underline;
}
</style>
