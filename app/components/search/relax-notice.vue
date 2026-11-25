<script lang="ts" setup>
import type { RelaxStep } from "#shared/search"

type Say = { [K in RelaxStep["kind"]]: (step: Extract<RelaxStep, { kind: K }>) => string }

const SAY: Say = {
  dates: ({ days }) => `your dates by ${days} days on each side`,
  budget: ({ percent }) => `your budget by ${percent}%`,
  preferences: ({ dropped }) => `dropped ${Chips.named(dropped)}`,
  moods: () => "turned your mood filter into a ranking",
  destinations: () => "widened your destinations to their continents",
  "dates-dropped": () => "dropped your dates",
  "budget-dropped": () => "dropped your budget",
  "place-dropped": () => "dropped your destinations",
}

const say = <K extends RelaxStep["kind"]>(step: Extract<RelaxStep, { kind: K }>): string => SAY[step.kind](step)

defineProps<{ steps: RelaxStep[] }>()
</script>

<template>
  <aside v-if="steps.length" class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
    <p class="font-medium">Nothing matched exactly, so I widened the search.</p>
    <ul class="mt-1 list-disc pl-5">
      <li v-for="step in steps" :key="step.kind">{{ say(step) }}</li>
    </ul>
  </aside>
</template>
