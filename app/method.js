// The HomeLedger Method — Kakeibo, the Japanese household ledger
// method, applied to the Okafor household's real November figures.
//
// This is a DIFFERENT method from the 50/30/20 calculator on the
// Calculators page: Kakeibo does not start from percentages. It starts
// from four questions — how much money do we have, how much would we
// like to save, how much are we spending, and how can we improve — and
// sorts every naira of spending into four pots:
//
//   Survival — the money the household must spend to live: rent, food,
//     transport, power and water, health.
//   Optional — the money it chooses to spend: eating out, cinema,
//     clothes, gifts and odds and ends.
//   Culture — the money that grows the household: school fees, books,
//     learning. For the Okafors that is Zara and Tobi's schooling.
//   Extra — the money the unexpected takes: a broken phone, a clinic
//     visit nobody planned. Nothing unexpected hit November, so this
//     pot spent nothing — which is itself a finding, not a blank.
//
// The pots are worked out from the live transactions every time the
// page loads, so the method can never disagree with the dashboard: the
// four pots always add up to exactly what the household spent
// (November: ₦879,350), and the savings the household set aside first
// (₦200,000) plus the money still unspent (₦215,650) complete the
// income (₦1,295,000).

import { CATEGORIES } from "./data.js";
import { naira, pct } from "./format.js";

// Which spending category belongs in which Kakeibo pot. Every
// category appears exactly once, so the pots can never double-count
// or lose a naira.
export const KAKEIBO_POTS = [
  {
    id: "survival",
    name: "Survival",
    blurb: "The money the household must spend to live — rent, food, transport, power, water, health.",
    cats: ["housing", "food", "transport", "utilities", "health"],
    color: "#166534",
  },
  {
    id: "optional",
    name: "Optional",
    blurb: "The money the household chooses to spend — eating out, cinema, clothes, gifts and extras.",
    cats: ["entertainment", "clothing", "misc"],
    color: "#d97706",
  },
  {
    id: "culture",
    name: "Culture",
    blurb: "The money that grows the household — school fees and books for Zara and Tobi.",
    cats: ["school"],
    color: "#0369a1",
  },
  {
    id: "extra",
    name: "Extra — the unexpected",
    blurb: "The money the unexpected takes. Nothing unexpected hit November, so this pot spent ₦0 — the buffer below is what would have caught it.",
    cats: [],
    color: "#78716c",
  },
];

// One pot worked out from live spending: what it spent, its share of
// income and of spending, and which categories it holds.
export function kakeiboPots(spent) {
  const spentTotal = Object.values(spent).reduce((a, b) => a + b, 0);
  return KAKEIBO_POTS.map((pot) => {
    const cats = pot.cats.map((id) => {
      const c = CATEGORIES.find((x) => x.id === id);
      return { id, label: c ? c.label : id, spent: spent[id] || 0 };
    });
    const amount = cats.reduce((s, c) => s + c.spent, 0);
    return {
      id: pot.id,
      name: pot.name,
      blurb: pot.blurb,
      color: pot.color,
      cats,
      amount,
      shareOfSpending: spentTotal ? Math.round((amount / spentTotal) * 1000) / 10 : 0,
    };
  });
}

// The four Kakeibo questions, answered with the household's live
// figures. `totals` is { income, spent, saved, left } from store.js.
export function kakeiboQuestions(totals) {
  const saveShortfall = Math.round(totals.income * 0.2) - totals.saved;
  return [
    {
      q: "1. How much money do we have?",
      a: naira(totals.income) + " came in this month — Chidi's salary, Adaeze's salary and her weekend tutoring.",
    },
    {
      q: "2. How much would we like to save?",
      a: "The household set aside " + naira(totals.saved) + " first, on the 5th, before the month's spending started. " +
        (saveShortfall > 0
          ? "That is " + Math.round((totals.saved / totals.income) * 100) + "% of income; a full fifth would be " +
            naira(Math.round(totals.income * 0.2)) + ", so " + naira(saveShortfall) + " more would close it."
          : "That is a full fifth of income — the target is met."),
    },
    {
      q: "3. How much are we spending?",
      a: naira(totals.spent) + " so far, on day 26 of 30 — " + naira(totals.left) + " is still unspent. " +
        "Survival takes the most of it; the Optional pot is the smallest, which is how the month stays in shape.",
    },
    {
      q: "4. How can we improve?",
      a: saveShortfall > 0
        ? "Move " + naira(saveShortfall) + " of the " + naira(totals.left) +
          " still unspent into savings before the 30th and the household saves a full fifth this month — " +
          "without cutting a single need, because the gap closes on the savings side."
        : "Hold the savings rate where it is and watch the Optional pot — it is the only pot the household can shrink without touching a need.",
    },
  ];
}

// Plain-English verdicts on the household's Kakeibo pots, from live
// figures. The savings verdict uses the same 20% target as the
// dashboard's 50/30/20 panel, so the two pages agree.
export function kakeiboVerdicts(pots, totals) {
  const lines = [];
  const survival = pots.find((p) => p.id === "survival");
  const optional = pots.find((p) => p.id === "optional");
  const extra = pots.find((p) => p.id === "extra");
  lines.push(
    "Survival takes " + naira(survival.amount) + " (" + pct(survival.amount, totals.income) + "% of income). " +
      "Rent alone is " + naira(survival.cats.find((c) => c.id === "housing").spent) +
      " — the pot is heavy because the essentials are fixed, not because the household is careless.",
  );
  lines.push(
    "Optional spending is only " + naira(optional.amount) + " (" + pct(optional.amount, totals.income) + "% of income) — " +
      "eating out, cinema, clothes and extras together cost less than one week of food. The wants are under control.",
  );
  if (extra.amount === 0) {
    lines.push(
      "Nothing unexpected hit November, so the Extra pot spent ₦0 — but the " + naira(totals.left) +
        " still unspent is the only buffer. One broken phone would take most of it, which is why the Safety Net page counts the emergency pots, not the leftover.",
    );
  }
  const savePct = pct(totals.saved, totals.income);
  if (savePct < 20) {
    lines.push(
      "Savings sit at " + savePct + "% of income — " + naira(Math.round(totals.income * 0.2) - totals.saved) +
        " short of a fifth. The money to close it is already in the household's hands: it is the unspent " +
        naira(totals.left) + ".",
    );
  } else {
    lines.push("Savings are at " + savePct + "% of income — the household saved a full fifth this month.");
  }
  return lines;
}

// The method's calculator: the household types its income and what it
// wants to save first, and the page works out the money left to live
// on and what each Kakeibo pot gets, using the household's real pot
// shares of spending. `shares` is the live share of spending per pot
// (from kakeiboPots), so the calculator moves when the real month
// moves. Returns nulls when the inputs make no sense, so the page can
// say so instead of showing a nonsense number.
export function kakeiboPlan(income, saveFirst, pots) {
  const inc = Math.max(0, Math.round(Number(income) || 0));
  const save = Math.max(0, Math.round(Number(saveFirst) || 0));
  if (inc <= 0) return { income: inc, save, toLiveOn: 0, pots: [], warning: "Enter a monthly income above ₦0." };
  const toLiveOn = inc - save;
  if (toLiveOn < 0) {
    return {
      income: inc, save, toLiveOn, pots: [],
      warning: "Save-first (" + naira(save) + ") is more than the income (" + naira(inc) + ") — nothing is left to live on.",
    };
  }
  const spentTotal = pots.reduce((s, p) => s + p.amount, 0);
  const planned = pots.map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    amount: Math.round((toLiveOn * p.amount) / Math.max(1, spentTotal)),
  }));
  const savePct = Math.round((save / inc) * 100);
  const warning =
    savePct < 10
      ? "Saving " + savePct + "% leaves plenty to live on, but the emergency fund grows slowly at that rate."
      : savePct > 30
        ? "Saving " + savePct + "% is ambitious — check the Survival pot still covers rent, food and transport."
        : "";
  return { income: inc, save, toLiveOn, pots: planned, warning, savePct };
}
