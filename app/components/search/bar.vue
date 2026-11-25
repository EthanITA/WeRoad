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
  <form class="flex flex-wrap items-end gap-3" @submit.prevent="submit">
    <label class="flex min-w-48 flex-1 flex-col gap-1 text-xs text-slate-500">
      Where or what
      <input
        v-model="text"
        type="search"
        placeholder="Christmas markets, Bali, a cooking class"
        class="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
      />
    </label>
    <label class="flex flex-col gap-1 text-xs text-slate-500">
      From
      <input v-model="from" type="date" class="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900" />
    </label>
    <label class="flex flex-col gap-1 text-xs text-slate-500">
      To
      <input v-model="to" type="date" class="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900" />
    </label>
    <button
      type="submit"
      :disabled="search.status === 'loading'"
      class="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
    >
      Search
    </button>
  </form>
</template>
