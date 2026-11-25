import { type AssistantPart, AssistantStream, type AssistantTurn, type ChatMessage } from "#shared/assistant"
import type { RelaxStep, SearchFilter, SearchResult, Tour, Trip } from "#shared/search"
import type { Chip } from "~/utils/chips"

export interface AnswerTurn {
  role: "assistant"
  parts: AssistantPart[]
  relaxed: RelaxStep[]
  reply: string
}

export type ChatTurn = { role: "user"; text: string } | AnswerTurn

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

type Chat = "idle" | "waiting" | "streaming" | "failed" | "stopped"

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
  let asked: AbortController | undefined

  const bookable = computed(
    () =>
      new Map(
        results.value.flatMap((trip) => trip.tours.map((tour): [string, BookableTour] => [tour.id, { trip, tour }])),
      ),
  )

  const departures = computed(() => results.value.flatMap((trip) => trip.tours).length)

  const answering = computed(() => chat.value === "waiting" || chat.value === "streaming")

  const messages = computed(() =>
    turns.value.flatMap((turn): ChatMessage[] =>
      turn.role === "user"
        ? [{ role: turn.role, content: turn.text }]
        : turn.reply
          ? [{ role: turn.role, content: turn.reply }]
          : [],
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

  const freshen = (result: SearchResult): void => {
    const before = new Set(Chips.of(filter.value).map(({ id }) => id))
    land(result)
    fresh.value = new Set(
      Chips.of(result.filter)
        .map(({ id }) => id)
        .filter((id) => !before.has(id)),
    )
    clearTimeout(fading)
    fading = setTimeout(() => (fresh.value = new Set()), 2400)
  }

  const apply = (turn: AssistantTurn): void => {
    freshen(turn)
    turns.value.push({ role: "assistant", parts: turn.parts, relaxed: turn.relaxed, reply: turn.reply })
  }

  const ask = async (text: string): Promise<void> => {
    if (answering.value) return
    turns.value.push({ role: "user", text })
    chat.value = "waiting"
    const { signal } = (asked = new AbortController())
    let answer: AnswerTurn | undefined
    const start = (): AnswerTurn => {
      if (answer) return answer
      answer = reactive<AnswerTurn>({ role: "assistant", parts: [], relaxed: [], reply: "" })
      turns.value.push(answer)
      chat.value = "streaming"
      return answer
    }
    try {
      const body = { filter: filter.value, messages: messages.value }
      const stream = await $fetch<ReadableStream<Uint8Array>>("/api/assistant", {
        method: "POST",
        body,
        signal,
        responseType: "stream",
      })
      for await (const event of AssistantStream.read(stream)) {
        if (event.type === "failed") throw new Error("the answer failed on the server")
        const turn = start()
        if (event.type === "part") turn.parts.push(event.part)
        else if (event.type === "results") {
          freshen(event.result)
          turn.relaxed = event.result.relaxed
        } else if (event.type === "text") turn.reply += event.text
        else {
          land(event.turn)
          Object.assign(turn, { parts: event.turn.parts, relaxed: event.turn.relaxed, reply: event.turn.reply })
          chat.value = "idle"
        }
      }
      if (chat.value !== "idle") throw new Error("the answer ended before done")
    } catch (error) {
      if (signal.aborted) return
      console.error("assistant failed", error)
      unsent = text
      if (answer) chat.value = "stopped"
      else {
        turns.value.pop()
        chat.value = "failed"
      }
    }
  }

  const askAgain = (): Promise<void> => {
    if (chat.value === "stopped") turns.value.splice(-2)
    return ask(unsent)
  }

  const resetChat = (): void => {
    asked?.abort()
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
    answering,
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
