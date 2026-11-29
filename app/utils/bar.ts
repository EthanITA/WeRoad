import type { SearchFilter } from "#shared/search"

export interface BarInput {
  text: string
  from: string
  to: string
}

const of = ({ text = "", departure }: SearchFilter): BarInput => ({
  text,
  from: departure?.from ?? "",
  to: departure?.to ?? "",
})

const dated = ({ from, to }: BarInput): Pick<SearchFilter, "departure" | "returnBy"> =>
  from && to ? { departure: { from, to }, returnBy: to } : {}

const retyped = (filter: SearchFilter, typed: string): SearchFilter => {
  const { text, ...rest } = filter
  const trimmed = typed.trim()
  return trimmed ? { ...rest, text: trimmed } : rest
}

const next = (filter: SearchFilter, bar: BarInput): SearchFilter => {
  const shown = of(filter)
  const texted = bar.text === shown.text ? filter : retyped(filter, bar.text)
  if (bar.from === shown.from && bar.to === shown.to) return texted
  const { departure, returnBy, ...undated } = texted
  return { ...undated, ...dated(bar) }
}

export const Bar = { next, of }
