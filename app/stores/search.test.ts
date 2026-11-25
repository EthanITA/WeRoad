import { registerEndpoint } from "@nuxt/test-utils/runtime"
import { readBody } from "h3"
import z from "zod"
import { expect, it } from "vitest"
import { AssistantStream, ChatMessage } from "#shared/assistant"
import { assistantTurn } from "~/fixtures/assistant-turn"

const bodies: unknown[] = []

registerEndpoint("/api/assistant", {
  method: "POST",
  handler: async (event) => {
    const body = await readBody(event)
    bodies.push(body)
    z.array(ChatMessage).min(1).parse(body.messages)
    return AssistantStream.encode({ type: "done", turn: assistantTurn })
  },
})

it("sends the filter and every earlier message, then lands the turn the server returns", async () => {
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
  expect(search.results).toEqual(assistantTurn.results)
  expect(search.status).toBe("idle")
})
