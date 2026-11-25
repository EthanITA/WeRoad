import { registerEndpoint } from "@nuxt/test-utils/runtime"
import { readBody } from "h3"
import z from "zod"
import { beforeEach, expect, it } from "vitest"
import { type AssistantEvent, AssistantStream, ChatMessage } from "#shared/assistant"
import { assistantTurn } from "~/fixtures/assistant-turn"

const [first = "", ...rest] = assistantTurn.reply.split(" ")

const answered: AssistantEvent[] = [
  ...assistantTurn.parts.map((part): AssistantEvent => ({ type: "part", part })),
  { type: "results", result: assistantTurn },
  { type: "text", text: first },
  { type: "text", text: ` ${rest.join(" ")}` },
  { type: "done", turn: assistantTurn },
]

const bodies: unknown[] = []
let events = answered

registerEndpoint("/api/assistant", {
  method: "POST",
  handler: async (event) => {
    const body = await readBody(event)
    bodies.push(body)
    z.array(ChatMessage).min(1).parse(body.messages)
    return events.map(AssistantStream.encode).join("")
  },
})

beforeEach(() => {
  bodies.length = 0
  events = answered
  $search().resetChat()
})

it("sends the filter and every earlier message, then lands the streamed turn", async () => {
  const search = $search()

  await search.ask("only trips with a cooking class")
  await search.ask("I only have 19-24 October")

  expect(bodies[1]).toEqual({
    filter: assistantTurn.filter,
    messages: [
      { role: "user", content: "only trips with a cooking class" },
      { role: "assistant", content: assistantTurn.reply },
      { role: "user", content: "I only have 19-24 October" },
    ],
  })
  expect(search.turns.map((turn) => turn.role)).toEqual(["user", "assistant", "user", "assistant"])
  expect(search.turns.at(-1)).toMatchObject({ parts: assistantTurn.parts, reply: assistantTurn.reply })
  expect(search.results).toEqual(assistantTurn.results)
  expect(search.chat).toBe("idle")
})

it("drops the message when the answer fails before any event", async () => {
  const search = $search()
  events = [{ type: "failed" }]

  await search.ask("somewhere warm")

  expect(search.turns).toEqual([])
  expect(search.chat).toBe("failed")
})

it("keeps what arrived when the answer stops early, and asks the same text again", async () => {
  const search = $search()
  events = [...answered.slice(0, -2), { type: "failed" }]

  await search.ask("somewhere warm")

  expect(search.turns.map((turn) => turn.role)).toEqual(["user", "assistant"])
  expect(search.results).toEqual(assistantTurn.results)
  expect(search.chat).toBe("stopped")

  events = answered
  await search.askAgain()

  expect(search.turns.map((turn) => turn.role)).toEqual(["user", "assistant"])
  expect(search.turns.at(-1)).toMatchObject({ reply: assistantTurn.reply })
  expect(search.chat).toBe("idle")
})
