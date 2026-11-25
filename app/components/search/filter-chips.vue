<script lang="ts" setup>
import type { SearchFilter } from "#shared/search"
import type { Chip } from "~/utils/chips"

const {
  filter = {},
  cleared = [],
  removable = false,
} = defineProps<{
  filter?: SearchFilter
  cleared?: (keyof SearchFilter)[]
  removable?: boolean
  fresh?: Set<string>
}>()

const emit = defineEmits<{ remove: [chip: Chip] }>()

const set = computed(() => Chips.of(filter))
const gone = computed(() => Chips.cleared(cleared))
</script>

<template>
  <TransitionGroup tag="ul" name="chip" appear class="relative flex flex-wrap gap-1.5" @before-leave="pin">
    <li v-for="(chip, index) in set" :key="chip.id" :style="{ '--i': index }">
      <UiChip
        :state="chip.mode === 'rank' ? 'rank' : 'selected'"
        :removable="removable"
        :fresh="fresh?.has(chip.id)"
        @remove="emit('remove', chip)"
      >
        {{ chip.label }}
      </UiChip>
    </li>
    <li v-for="chip in gone" :key="chip.id">
      <UiChip state="cleared">{{ chip.label }}</UiChip>
    </li>
  </TransitionGroup>
</template>
