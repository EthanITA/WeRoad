import { expect, it } from "vitest"
import type { SearchFilter } from "#shared/search"
import { Bar } from "~/utils/bar"

const backBy15January: SearchFilter = {
  destinations: ["Korea"],
  departure: { from: "2027-01-01", to: "2027-01-31" },
  returnBy: "2027-01-15",
}

it("removes the text when the bar is cleared", () => {
  const filter: SearchFilter = { text: "cooking class", destinations: ["Italy"] }

  expect(Bar.next(filter, { ...Bar.of(filter), text: "" })).toStrictEqual({ destinations: ["Italy"] })
  expect(Bar.next(filter, { ...Bar.of(filter), text: "   " })).toStrictEqual({ destinations: ["Italy"] })
})

it("replaces the text and keeps the dates when only the text changed", () => {
  const typed = { ...Bar.of(backBy15January), text: "temples" }

  expect(Bar.next(backBy15January, typed)).toStrictEqual({ ...backBy15January, text: "temples" })
})

it("trims what the user typed", () => {
  const typed = { ...Bar.of(backBy15January), text: " temples " }

  expect(Bar.next(backBy15January, typed)).toStrictEqual({ ...backBy15January, text: "temples" })
})

it("keeps the filter's own text when the user left it as shown and moved the dates", () => {
  const filter: SearchFilter = { ...backBy15January, text: " cooking class " }
  const moved = { ...Bar.of(filter), from: "2027-02-01", to: "2027-02-10" }

  expect(Bar.next(filter, moved)).toStrictEqual({
    destinations: ["Korea"],
    text: " cooking class ",
    departure: { from: "2027-02-01", to: "2027-02-10" },
    returnBy: "2027-02-10",
  })
})

it("keeps a return date with no departure when the bar has no dates", () => {
  const filter: SearchFilter = { returnBy: "2026-12-20" }

  expect(Bar.next(filter, { text: "beach", from: "", to: "" })).toStrictEqual({ returnBy: "2026-12-20", text: "beach" })
})

it("sets the departure and the return date when the user changed the dates", () => {
  const moved = { ...Bar.of(backBy15January), from: "2027-02-01", to: "2027-02-10" }

  expect(Bar.next(backBy15January, moved)).toStrictEqual({
    destinations: ["Korea"],
    departure: { from: "2027-02-01", to: "2027-02-10" },
    returnBy: "2027-02-10",
  })
})

it("removes the departure and the return date when the user cleared a date", () => {
  for (const cleared of [{ from: "2027-01-01", to: "" }, { from: "", to: "" }]) {
    expect(Bar.next(backBy15January, { text: "", ...cleared })).toStrictEqual({ destinations: ["Korea"] })
  }
})
