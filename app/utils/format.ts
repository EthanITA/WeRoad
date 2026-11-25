import type { SalesStatus } from "#shared/catalog"
import type { IconName } from "~/components/ui/icon.vue"

export interface StatusBadge {
  label: string
  tone: "neutral" | "secondary" | "success" | "hot"
  icon?: IconName
}

const price = (eur: number): string =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(eur)

const score = (value: number): string =>
  new Intl.NumberFormat("en-IE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)

const count = (value: number): string => new Intl.NumberFormat("en-IE").format(value)

const discount = (price: number, base: number): string => `-${Math.round((1 - price / base) * 100)}%`

const day = (iso: string): string =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso))

const range = (from: string, to: string): string => `${day(from)} to ${day(to)}`

const plural = (count: number, word: string): string => (count === 1 ? word : `${word}s`)

const status = (sales: SalesStatus): StatusBadge | undefined => {
  const BADGES: Partial<Record<SalesStatus, StatusBadge>> = {
    PLANNED: { label: "Available", tone: "neutral" },
    ALMOST_CONFIRMED: { label: "Almost confirmed", tone: "secondary" },
    CONFIRMED: { label: "Confirmed", tone: "success" },
    ALMOST_FULL: { label: "Last seats", tone: "hot", icon: "fire" },
  }
  return BADGES[sales]
}

export const Format = { count, day, discount, plural, price, range, score, status }
