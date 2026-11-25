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
.prose-reply[data-streaming="true"] :deep(p:last-child)::after {
  @apply ml-1 inline-block h-3.5 w-1.5 animate-caret rounded-sm bg-highlights align-[-0.125rem] content-[''] motion-reduce:animate-none;
}
.prose-reply :deep(a) {
  @apply font-medium text-secondary underline;
}
</style>
