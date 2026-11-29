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

const next = (filter: SearchFilter, { text, from, to }: BarInput): SearchFilter => {
  const { departure, returnBy, ...rest } = filter
  const dated = from && to ? { departure: { from, to }, returnBy: to } : {}
  return { ...rest, ...dated, ...(text ? { text } : {}) }
}

export const Bar = { next, of }
