const price = (eur: number): string =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(eur)

const day = (iso: string): string =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso))

const range = (from: string, to: string): string => `${day(from)} – ${day(to)}`

export const Format = { day, price, range }
