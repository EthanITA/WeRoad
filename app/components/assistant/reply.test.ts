import { mountSuspended } from "@nuxt/test-utils/runtime"
import { flushPromises } from "@vue/test-utils"
import { expect, it } from "vitest"
import { assistantTurn } from "~/fixtures/assistant-turn"
import AssistantReply from "./reply.vue"

const render = async (text: string) => {
  const wrapper = await mountSuspended(AssistantReply, { props: { text } })
  await flushPromises()
  return wrapper
}

it("renders a trip card for each :tour id the server returned", async () => {
  $search().apply(assistantTurn)
  const wrapper = await render(assistantTurn.reply)
  expect(wrapper.findAll(".tour-card")).toHaveLength(2)
})

it("renders nothing for a :tour id the server did not return", async () => {
  $search().apply(assistantTurn)
  const wrapper = await render(':tour{id="15-5"}')
  expect(wrapper.findAll(".tour-card")).toHaveLength(0)
})
