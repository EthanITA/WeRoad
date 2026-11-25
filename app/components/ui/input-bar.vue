<template>
  <form class="input-bar"><slot /></form>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.input-bar {
  @apply flex items-center gap-1.5 rounded-lg bg-white p-1.5 shadow-bar outline outline-gray-950/10 transition-[outline-color] duration-(--duration-hover) focus-within:outline-gray-400;
}
</style>
