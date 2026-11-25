import type { Trip } from "#shared/search"
import { mountSuspended } from "@nuxt/test-utils/runtime"
import { expect, it } from "vitest"
import SearchTripCard from "./trip-card.vue"

const trip: Trip = {
  id: 1,
  title: "Greece Express",
  url: "https://www.weroad.com/",
  destination: "Greece",
  destinationLabel: "Greece Express",
  continent: "Europe",
  numberOfDays: 8,
  rating: { value: 5, count: 1240 },
  tours: [
    { id: "1-1", startingDate: "2026-11-01", endingDate: "2026-11-08", priceEur: 1100, seatsLeft: 4, salesStatus: "CONFIRMED", isConfirmed: true },
    { id: "1-2", startingDate: "2026-12-01", endingDate: "2026-12-08", priceEur: 920, basePriceEur: 1000, seatsLeft: 9, salesStatus: "PLANNED", isConfirmed: false },
  ],
}

it("shows the rating and the cheapest departure's old price with its discount", async () => {
  const wrapper = await mountSuspended(SearchTripCard, { props: { trip } })
  expect(wrapper.text()).toContain("5.0")
  expect(wrapper.text()).toContain("(1,240)")
  expect(wrapper.find(".trip-was").text()).toBe("€1,000-8%")
  expect(wrapper.findAll(".departure-base").map((base) => base.text())).toEqual(["€1,000"])
})

it("shows neither when the data has none", async () => {
  const bare: Trip = { ...trip, rating: undefined, tours: trip.tours.map(({ basePriceEur: _, ...tour }) => tour) }
  const wrapper = await mountSuspended(SearchTripCard, { props: { trip: bare } })
  expect(wrapper.text()).not.toContain("(1,240)")
  expect(wrapper.find(".trip-was").exists()).toBe(false)
  expect(wrapper.find(".departure-base").exists()).toBe(false)
})
