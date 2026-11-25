import type { AssistantTurn } from "#shared/assistant"

export const userMessage = "only early December, under 650 euros, and do I tip in France?"

export const assistantTurn = {
  filter: {
    text: "christmas markets",
    departure: { from: "2026-12-01", to: "2026-12-07" },
    returnBy: "2026-12-07",
    maxPriceEur: 650,
    moods: [
      { mood: "relax", mode: "rank" },
      { mood: "culture", mode: "filter" },
    ],
  },
  results: [
    {
      id: 14,
      url: "https://www.weroad.com/destinations/strasbourg-colmar-christmas-markets",
      title: "Strasbourg and Colmar Express: the magic of Christmas markets, fine wines, and relaxation",
      destination: "France",
      destinationLabel: "Strasbourg and Colmar",
      continent: "Europe",
      numberOfDays: 5,
      tours: [
        {
          id: "14-2",
          startingDate: "2026-12-01",
          endingDate: "2026-12-05",
          priceEur: 619,
          seatsLeft: 4,
          salesStatus: "CONFIRMED",
          isConfirmed: true,
        },
        {
          id: "14-5",
          startingDate: "2026-12-10",
          endingDate: "2026-12-14",
          priceEur: 619,
          seatsLeft: 6,
          salesStatus: "CONFIRMED",
          isConfirmed: true,
        },
      ],
    },
  ],
  relaxed: [{ kind: "dates", days: 7 }],
  parts: [
    {
      tool: "update_search",
      set: {
        departure: { from: "2026-12-01", to: "2026-12-07" },
        returnBy: "2026-12-07",
        maxPriceEur: 650,
        moods: [{ mood: "culture", mode: "filter" }],
      },
      clear: ["activities"],
    },
    {
      tool: "answer_faq",
      id: 30,
      title: "Do I need to tip in France?",
      url: "https://weroadsupport-travel.zendesk.com/hc/en-gb/articles/28381723713554-Do-I-need-to-tip-in-France",
    },
  ],
  reply: [
    "Tipping in France is optional because the service charge is already in the bill. One trip fits your search, and I widened your dates by a week to show its second departure.",
    ':tour{id="14-2"}',
    ':tour{id="14-5"}',
    'Bali :tour{id="15-5"} is not in your results, so this line shows no card for it.',
  ].join("\n\n"),
} satisfies AssistantTurn
