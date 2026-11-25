import type { AssistantPart, AssistantTurn } from "#shared/assistant"
import type { RelaxStep, SearchFilter, SearchResult, Tour, Trip } from "#shared/search"

export type ChatTurn =
  | { role: "user"; text: string }
  | { role: "assistant"; parts: AssistantPart[]; relaxed: RelaxStep[]; reply: string }

export interface BarInput {
  text: string
  from: string
  to: string
}

export interface BookableTour {
  trip: Trip
  tour: Tour
}

type Status = "idle" | "loading" | "failed"

type Panel = "closed" | "open" | "expanded"

export const $search = defineStore("search", () => {
  const filter = ref<SearchFilter>({})
  const turns = ref<ChatTurn[]>([])
  const results = ref<Trip[]>([])
  const relaxed = ref<RelaxStep[]>([])
  const status = ref<Status>("idle")
  const panel = ref<Panel>("closed")

  const bookable = computed(
    () =>
      new Map(
        results.value.flatMap((trip) => trip.tours.map((tour): [string, BookableTour] => [tour.id, { trip, tour }])),
      ),
  )

  const messages = computed(() =>
    turns.value.map((turn) =>
      turn.role === "user" ? { role: turn.role, content: turn.text } : { role: turn.role, content: turn.reply },
    ),
  )

  const land = (response: SearchResult): void => {
    filter.value = response.filter
    results.value = response.results
    relaxed.value = response.relaxed
    status.value = "idle"
  }

  const fail = (error: unknown): void => {
    console.error("search failed", error)
    status.value = "failed"
  }

  const search = async (next: SearchFilter): Promise<void> => {
    status.value = "loading"
    try {
      land(await $fetch<SearchResult>("/api/search", { method: "POST", body: { filter: next } }))
    } catch (error) {
      fail(error)
    }
  }

  const submitBar = ({ text, from, to }: BarInput): Promise<void> => {
    const { departure, returnBy, ...rest } = filter.value
    const dated = from && to ? { departure: { from, to }, returnBy: to } : {}
    return search({ ...rest, ...dated, ...(text ? { text } : {}) })
  }

  const apply = (turn: AssistantTurn): void => {
    land(turn)
    turns.value.push({ role: "assistant", parts: turn.parts, relaxed: turn.relaxed, reply: turn.reply })
  }

  const ask = async (text: string): Promise<void> => {
    turns.value.push({ role: "user", text })
    status.value = "loading"
    try {
      const body = { filter: filter.value, messages: messages.value }
      apply(await $fetch<AssistantTurn>("/api/assistant", { method: "POST", body }))
    } catch (error) {
      fail(error)
    }
  }

  return { filter, turns, results, relaxed, status, panel, bookable, apply, ask, search, submitBar }
})
