<script lang="ts" setup>
import type { IconName } from "./icon.vue"

const { icon = "compass-outline" } = defineProps<{ icon?: IconName; title: string }>()
</script>

<template>
  <div class="empty">
    <UiIcon :name="icon" />
    <p class="typo-title">{{ title }}</p>
    <p v-if="$slots.default" class="max-w-md typo-meta"><slot /></p>
    <slot name="action" />
  </div>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.empty {
  @apply grid justify-items-center gap-2 px-6 py-10 text-center;
}
.empty > .icon {
  @apply size-8 text-gray-400;
}
</style>
