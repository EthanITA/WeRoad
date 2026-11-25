<script lang="ts" setup>
const search = $search()
</script>

<template>
  <div class="flex flex-1 flex-col justify-center gap-4">
    <h3 class="text-center typo-heading">Not sure where to go?</h3>
    <p class="flex items-center gap-1 typo-label">
      <UiIcon name="lightbulb-outline" size="sm" />Say a place, your dates, a budget or a mood
    </p>
    <div class="flex flex-col items-start gap-2">
      <p class="typo-label">Try one of these</p>
      <UiButton
        v-for="suggestion in suggestions"
        :key="suggestion"
        variant="suggestion"
        size="sm"
        @click="search.ask(suggestion)"
      >
        {{ suggestion }}<UiIcon name="arrow-right" size="sm" />
      </UiButton>
    </div>
  </div>
</template>
