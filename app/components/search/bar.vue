<script lang="ts" setup>
const search = $search()

const bar = ref(Bar.of(search.filter))

watch(
  () => search.filter,
  (filter) => (bar.value = Bar.of(filter)),
)

const submit = (): Promise<void> => search.submitBar(bar.value)
</script>

<template>
  <UiInputBar @submit.prevent="submit">
    <UiField
      v-model="bar.text"
      label="Where or what"
      type="search"
      placeholder="Christmas markets, Bali, a cooking class"
      class="flex-2"
    />
    <UiField v-model="bar.from" label="From" type="date" />
    <UiField v-model="bar.to" label="To" type="date" />
    <UiButton type="submit" size="lg" square :loading="search.status === 'loading'" aria-label="Search">
      <UiIcon name="magnify" size="lg" />
    </UiButton>
  </UiInputBar>
</template>
