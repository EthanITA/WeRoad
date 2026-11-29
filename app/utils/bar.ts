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

const next = (filter: SearchFilter, bar: BarInput): SearchFilter => {
  const { text, ...rest } = filter
  const typed = bar.text.trim()
  const texted = typed ? { ...rest, text: typed } : rest
  const shown = of(filter)
  if (bar.from === shown.from && bar.to === shown.to) return texted
  const { departure, returnBy, ...undated } = texted
  return { ...undated, ...dated(bar) }
}

export const Bar = { next, of }
