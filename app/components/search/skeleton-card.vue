<template>
  <UiCard class="flex flex-col overflow-hidden" aria-hidden="true">
    <div class="flex flex-col gap-2 px-4 pt-4 pb-3.5">
      <UiSkeleton class="h-3 w-2/5" />
      <UiSkeleton class="h-6 w-7/10" />
    </div>
    <UiDivider />
    <div class="flex flex-col gap-3 px-4 py-3.5">
      <UiSkeleton class="h-10" />
      <UiSkeleton class="h-4 w-1/2" />
      <UiSkeleton class="h-12" />
      <UiSkeleton class="h-12" />
    </div>
    <UiDivider />
    <div class="flex items-end justify-between px-4 py-3.5">
      <UiSkeleton class="h-11 w-20" />
      <UiSkeleton class="h-11 w-26" />
    </div>
  </UiCard>
</template>
