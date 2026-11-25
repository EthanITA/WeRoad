<script lang="ts" setup>
const search = $search()

const text = ref("")
const from = ref("")
const to = ref("")

watch(
  () => search.filter,
  ({ text: current = "", departure }) => {
    text.value = current
    from.value = departure?.from ?? ""
    to.value = departure?.to ?? ""
  },
  { immediate: true },
)

const submit = (): Promise<void> => search.submitBar({ text: text.value, from: from.value, to: to.value })
</script>

<template>
  <UiInputBar @submit.prevent="submit">
    <UiField
      v-model="text"
      label="Where or what"
      type="search"
      placeholder="Christmas markets, Bali, a cooking class"
      class="flex-2"
    />
    <UiField v-model="from" label="From" type="date" />
    <UiField v-model="to" label="To" type="date" />
    <UiButton type="submit" size="lg" square :loading="search.status === 'loading'" aria-label="Search">
      <UiIcon name="magnify" size="lg" />
    </UiButton>
  </UiInputBar>
</template>
