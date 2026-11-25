import { type AssistantPart, AssistantStream, type AssistantTurn } from "#shared/assistant"
import type { RelaxStep, SearchFilter, SearchResult, Tour, Trip } from "#shared/search"
import type { Chip } from "~/utils/chips"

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

type Status = "booting" | "idle" | "loading" | "failed"

type Chat = "idle" | "asking" | "failed"

type Panel = "closed" | "open" | "expanded"

export const $search = defineStore("search", () => {
  const filter = ref<SearchFilter>({})
  const turns = ref<ChatTurn[]>([])
  const results = ref<Trip[]>([])
  const relaxed = ref<RelaxStep[]>([])
  const status = ref<Status>("booting")
  const chat = ref<Chat>("idle")
  const panel = ref<Panel>("closed")
  const seen = ref(false)
  const fresh = ref(new Set<string>())
  const flash = ref<number>()

  let tried: SearchFilter = {}
  let unsent = ""
  let fading: ReturnType<typeof setTimeout> | undefined

  const bookable = computed(
    () =>
      new Map(
        results.value.flatMap((trip) => trip.tours.map((tour): [string, BookableTour] => [tour.id, { trip, tour }])),
      ),
  )

  const departures = computed(() => results.value.flatMap((trip) => trip.tours).length)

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

  const search = async (next: SearchFilter): Promise<void> => {
    tried = next
    if (status.value !== "booting") status.value = "loading"
    try {
      land(await $fetch<SearchResult>("/api/search", { method: "POST", body: { filter: next } }))
    } catch (error) {
      console.error("search failed", error)
      status.value = "failed"
    }
  }

  const retry = (): Promise<void> => search(tried)

  const submitBar = ({ text, from, to }: BarInput): Promise<void> => {
    const { departure, returnBy, ...rest } = filter.value
    const dated = from && to ? { departure: { from, to }, returnBy: to } : {}
    return search({ ...rest, ...dated, ...(text ? { text } : {}) })
  }

  const removeChip = (chip: Chip): Promise<void> => search(Chips.remove(filter.value, chip))

  const apply = (turn: AssistantTurn): void => {
    const before = new Set(Chips.of(filter.value).map(({ id }) => id))
    land(turn)
    turns.value.push({ role: "assistant", parts: turn.parts, relaxed: turn.relaxed, reply: turn.reply })
    fresh.value = new Set(
      Chips.of(turn.filter)
        .map(({ id }) => id)
        .filter((id) => !before.has(id)),
    )
    clearTimeout(fading)
    fading = setTimeout(() => (fresh.value = new Set()), 2400)
  }

  const ask = async (text: string): Promise<void> => {
    if (chat.value === "asking") return
    turns.value.push({ role: "user", text })
    chat.value = "asking"
    try {
      const body = { filter: filter.value, messages: messages.value }
      const stream = await $fetch<ReadableStream<Uint8Array>>("/api/assistant", {
        method: "POST",
        body,
        responseType: "stream",
      })
      for await (const event of AssistantStream.read(stream)) {
        if (event.type === "failed") throw new Error("the assistant stopped early")
        if (event.type === "done") apply(event.turn)
      }
      chat.value = "idle"
    } catch (error) {
      console.error("assistant failed", error)
      turns.value.pop()
      unsent = text
      chat.value = "failed"
    }
  }

  const askAgain = (): Promise<void> => ask(unsent)

  const resetChat = (): void => {
    turns.value = []
    chat.value = "idle"
  }

  const open = (): void => {
    panel.value = "open"
    seen.value = true
  }

  const reveal = (id: number): void => {
    const widen = panel.value === "open"
    if (widen) panel.value = "expanded"
    setTimeout(
      () => {
        flash.value = id
        setTimeout(() => {
          if (flash.value === id) flash.value = undefined
        }, 1600)
      },
      widen ? 500 : 0,
    )
  }

  return {
    filter,
    turns,
    results,
    relaxed,
    status,
    chat,
    panel,
    seen,
    fresh,
    flash,
    bookable,
    departures,
    apply,
    ask,
    askAgain,
    open,
    removeChip,
    resetChat,
    retry,
    reveal,
    search,
    submitBar,
  }
})
