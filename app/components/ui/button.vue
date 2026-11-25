<script lang="ts" setup>
const {
  variant = "primary",
  size = "md",
  type = "button",
  target = "_blank",
  square = false,
  block = false,
  loading = false,
} = defineProps<{
  variant?: "primary" | "outline" | "suggestion" | "ai" | "control" | "ghost"
  size?: "sm" | "md" | "lg"
  type?: "button" | "submit"
  href?: string
  target?: string
  square?: boolean
  block?: boolean
  loading?: boolean
}>()
</script>

<template>
  <a
    v-if="href"
    :href="href"
    :target="target"
    :rel="target === '_blank' ? 'noopener' : undefined"
    class="button"
    :data-variant="variant"
    :data-size="size"
    :data-square="square"
    :data-block="block"
  >
    <span class="button-label"><slot /></span>
  </a>
  <button
    v-else
    :type="type"
    class="button"
    :data-variant="variant"
    :data-size="size"
    :data-square="square"
    :data-block="block"
    :aria-busy="loading"
  >
    <span class="button-label"><slot /></span>
    <span v-if="loading" class="button-spinner" aria-hidden="true" />
  </button>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.button {
  @apply relative inline-flex h-11 flex-none cursor-pointer items-center justify-center gap-2 rounded-md px-4 text-base/none font-medium whitespace-nowrap active:scale-97 disabled:pointer-events-none motion-reduce:active:scale-100;
  transition:
    background-color var(--duration-hover),
    color var(--duration-hover),
    outline-color var(--duration-hover),
    scale var(--duration-press) var(--ease-enter);
}
.button[data-size="sm"] {
  @apply h-9 gap-1 px-3 text-sm/none;
}
.button[data-size="lg"] {
  @apply h-14 px-5;
}
.button[data-square="true"] {
  @apply aspect-square px-0;
}
.button[data-block="true"] {
  @apply flex w-full;
}
.button[data-variant="primary"] {
  @apply bg-primary text-white hover:bg-primary-hover disabled:bg-gray-300;
}
.button[data-variant="outline"] {
  @apply text-gray-700 outline -outline-offset-1 outline-gray-300 hover:bg-gray-50 hover:text-gray-800 hover:outline-gray-400;
}
.button[data-variant="suggestion"] {
  @apply text-secondary outline -outline-offset-1 outline-secondary hover:bg-secondary-50 hover:text-secondary-hover hover:outline-secondary-hover;
}
.button[data-variant="ai"] {
  @apply text-gray-800 outline -outline-offset-1 outline-highlights-500 hover:bg-highlights-50 hover:outline-highlights-600;
}
.button[data-variant="control"] {
  @apply border border-gray-300 bg-white text-gray-800 shadow-control hover:bg-gray-50;
}
.button[data-variant="ghost"] {
  @apply text-gray-700 hover:bg-gray-50;
}
.button:not([data-variant="primary"]):disabled {
  @apply text-gray-400 outline-gray-200;
}
.button:focus-visible {
  @apply outline-2 outline-offset-2 outline-secondary;
}
.button-label {
  @apply inline-flex items-center gap-[inherit] transition-opacity duration-(--duration-pop) ease-enter;
}
.button[aria-busy="true"] {
  @apply pointer-events-none;
}
.button[aria-busy="true"] .button-label {
  @apply opacity-0;
}
.button-spinner {
  @apply absolute inset-0 grid place-items-center after:size-4.5 after:animate-spin after:rounded-full after:border-2 after:border-current after:border-r-transparent;
}
</style>
