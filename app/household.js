// The household and its money rules — who the Okafors are, where
// the money comes from, and the six rules the household lives by.
//
// The rules are not slogans: every one is checked against the live
// figures each time the page loads, and the page says plainly whether
// the household kept it this month. A rule that fails says what would
// fix it, in naira. The household can also tick a rule off itself and
// add a rule of its own — rules added here last until the page is
// left, and the score at the top counts the rules the household says
// it kept, not the ones the figures prove.
//
// The checks reuse the same totals as the dashboard, so a rule can
// never pass here and fail there: income ₦1,295,000, spent ₦879,350,
// saved ₦200,000, left ₦215,650.

import { HOUSEHOLD, INCOME_SOURCES, BILLS, TODAY_DAY } from "./data.js";
import { naira, pct } from "./format.js";

// Rules the household added on this page. They live in memory only —
// they last until the page is left — and the page says so next to the
// form, so nobody mistakes them for the household's standing rules.
let addedRules = [];

// The household's six standing rules, each checked against live
// figures. `totals` is { income, spent, saved, left, spentByCat,
// budgets, goals, bills } — everything the check needs, passed in
// from the page so the rules never compute their own totals.
export function householdRules(t) {
  const rentShare = pct(t.spentByCat.housing, t.income);
  const savePct = pct(t.saved, t.income);
  const saveShortfall = Math.round(t.income * 0.2) - t.saved;
  const foodLeft = t.budgets.food - t.spentByCat.food;
  const overdue = t.bills.filter((b) => b.month === "Nov" && b.dueDay <= TODAY_DAY && !b.paid);
  const december = t.goals.find((g) => g.id === "december");
  const decemberPct = december ? pct(december.saved, december.target) : 0;
  return [
    {
      id: "pay-first",
      rule: "Pay yourself first",
      detail: "The savings transfer goes out on the 5th, before the month's spending starts — never from what is left at the end.",
      figure: naira(t.saved) + " saved on Nov 5, against a " + naira(200000) + " target",
      kept: t.saved >= 200000,
      why: t.saved >= 200000
        ? "Kept — the full transfer went out on the 5th, as planned."
        : "Missed — only " + naira(t.saved) + " went to savings. Move the rest before the 30th.",
    },
    {
      id: "rent-fifth",
      rule: "Rent stays under a fifth of income",
      detail: "A 3-bed flat in Lekki is the household's biggest fixed cost, so it is capped at 20% of what comes in.",
      figure: naira(t.spentByCat.housing) + " rent is " + rentShare + "% of " + naira(t.income),
      kept: rentShare <= 20,
      why: rentShare <= 20
        ? "Kept — rent sits just inside the cap, with " + naira(Math.round(t.income * 0.2) - t.spentByCat.housing) + " of headroom."
        : "Missed — rent is " + (rentShare - 20) + " points over the cap. The cap can only move when the lease does.",
    },
    {
      id: "food-budget",
      rule: "Food stays inside its budget",
      detail: "Shoprite for the big shop, Mile 12 market for the fresh stuff — the two together have ₦220,000 for the month.",
      figure: naira(t.spentByCat.food) + " spent of a " + naira(t.budgets.food) + " food budget",
      kept: t.spentByCat.food <= t.budgets.food,
      why: foodLeft >= 0
        ? "Kept — " + naira(foodLeft) + " of the food budget is still there for the last 4 days."
        : "Missed — food is " + naira(-foodLeft) + " over budget. The last 4 days eat from the leftover, not from a top-up.",
    },
    {
      id: "save-fifth",
      rule: "Save a fifth of income",
      detail: "One naira in five goes to the future — the emergency fund, the goals, the car. The 50/30/20 page shows the same target.",
      figure: naira(t.saved) + " saved is " + savePct + "% of income",
      kept: savePct >= 20,
      why: savePct >= 20
        ? "Kept — the household saved a full fifth this month."
        : "Missed — savings are " + naira(saveShortfall) + " short of a fifth. The money is already there: it is the unspent " + naira(t.left) + ".",
    },
    {
      id: "bills-on-time",
      rule: "Every bill paid on time",
      detail: "Nothing overdue, ever — a missed bill costs more than the bill. November's water bill was paid on the 20th.",
      figure: overdue.length === 0 ? "No bill overdue" : overdue.length + " bill" + (overdue.length > 1 ? "s" : "") + " overdue",
      kept: overdue.length === 0,
      why: overdue.length === 0
        ? "Kept — nothing is overdue, and December's bills are all dated on the Calendar page."
        : "Missed — " + overdue.map((b) => b.desc).join(", ") + " is overdue. Pay it before it grows.",
    },
    {
      id: "christmas-funded",
      rule: "Christmas is funded, not borrowed",
      detail: "Detty December — Christmas and the trip home — is saved for through the year, never put on the card.",
      figure: naira(december ? december.saved : 0) + " of " + naira(december ? december.target : 0) + " saved (" + decemberPct + "%)",
      kept: decemberPct >= 70,
      why: decemberPct >= 70
        ? "Kept — " + decemberPct + "% saved with a month to go. Adaeze's tutoring money covers the rest."
        : "Behind — only " + decemberPct + "% saved. The tutoring money has to close it, or Christmas shrinks.",
    },
  ];
}

// How the income is shared between the household's earners, from the
// income sources list. Shares always add up to 100%.
export function incomeShares(sources) {
  const total = sources.reduce((s, x) => s + x.amount, 0);
  return sources.map((s) => ({
    who: s.who,
    what: s.what,
    amount: s.amount,
    share: total ? Math.round((s.amount / total) * 1000) / 10 : 0,
  }));
}

// The rules the household added on this page, in the order they were
// added. The page renders these after the standing rules.
export function extraRules() {
  return addedRules;
}

// Adds a rule typed into the form. Returns the rule, or null when the
// form was empty — the page then says what is missing instead of
// adding a blank row.
export function addHouseholdRule(text) {
  const clean = String(text || "").trim().slice(0, 120);
  if (!clean) return null;
  const rule = { id: "extra-" + (addedRules.length + 1), rule: clean, detail: "A rule the household added itself.", figure: "Added on this page", kept: true, why: "Kept, by the household's own say-so — tick it off if it slips.", extra: true };
  addedRules.push(rule);
  return rule;
}

// The household, as the page introduces it.
export function householdIntro() {
  return {
    name: HOUSEHOLD.name,
    place: HOUSEHOLD.place,
    members: HOUSEHOLD.members,
    month: HOUSEHOLD.month,
  };
}
