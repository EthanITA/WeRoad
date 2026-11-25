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
  <Transition name="expand">
    <div v-if="steps.length">
      <UiNotice icon="arrow-expand-horizontal" title="Nothing matched exactly, so I widened the search.">
        <ul>
          <li v-for="step in steps" :key="step.kind">{{ say(step) }}</li>
        </ul>
      </UiNotice>
    </div>
  </Transition>
</template>
