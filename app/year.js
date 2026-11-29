// The year ahead — a 12-month projection from the household's live
// November figures, December 2026 to November 2027.
//
// The projection is deliberately plain about what it assumes, so
// nothing it shows can quietly contradict the rest of the site:
// every month's income is November's income (₦1,295,000), every
// month's spending starts from November's spending (₦879,350) and
// every month's saving starts from the ₦200,000 the household sets
// aside first. Change the saving or the spending below and the whole
// year — the table, the year-end position and when each goal lands —
// recomputes from those same figures.
//
// The months with known dates on them are marked, not charged twice:
// December's bills (₦372,500 from the Bills page) and the Detty
// December goal are paid out of the savings pot and the leftover, and
// the January school fees and the March generator are what the
// savings-goals planner is already saving toward — the page says
// which pot pays for each, so the projection never counts a naira
// in two places at once.

import { GOALS, BILLS, SAVINGS_GOALS } from "./data.js";
import { naira } from "./format.js";

// The twelve months of the projection, starting with next month.
export const YEAR_MONTHS = [
  "Dec 2026", "Jan 2027", "Feb 2027", "Mar 2027", "Apr 2027", "May 2027",
  "Jun 2027", "Jul 2027", "Aug 2027", "Sep 2027", "Oct 2027", "Nov 2027",
];

// What is already known about a month, from the household's own
// lists — a date the savings are working toward, or a bill the month
// has to carry. These are markers on the table, not extra charges:
// the money for them comes out of the saving and the leftover the
// projection already counts.
export function yearMarkers() {
  return {
    "Dec 2026": "December bills " + naira(decemberBillsTotal()) + " · Detty December goal due",
    "Jan 2027": "Term 2 school fees — " + naira(goalRemaining("sg2")) + " still to save by Jan 10",
    "Mar 2027": "New generator — " + naira(goalRemaining("sg1")) + " still to save by Mar 15",
    "Jun 2027": "Emergency fund (planner pot) — " + naira(goalRemaining("sg3")) + " still to save by Jun 30",
  };
}

// The December bills, from the Bills page's own list — the month's
// fixed charges, rent included.
export function decemberBillsTotal() {
  return BILLS.filter((b) => b.month === "Dec").reduce((s, b) => s + b.amount, 0);
}

// What is still to save toward one of the planner's goals, by id.
// Unknown ids are ₦0, so a missing goal can never inflate the year.
export function goalRemaining(id) {
  const g = SAVINGS_GOALS.find((x) => x.id === id);
  return g ? Math.max(0, g.target - g.saved) : 0;
}

// One month of the projection: income, spending and saving from the
// household's live month, the money left over, and the running
// totals. `spendChange` is the household's own adjustment — negative
// when it plans to spend less, positive when it plans to spend more.
export function projectMonth(income, baseSpent, monthlySaving, spendChange, runningSaved, runningLeft) {
  const spent = Math.max(0, baseSpent + spendChange);
  const saved = Math.max(0, monthlySaving);
  const left = income - spent - saved;
  return {
    spent,
    saved,
    left,
    runningSaved: runningSaved + saved,
    runningLeft: runningLeft + left,
  };
}

// The whole year: twelve months of the same plan, with running
// totals, the year-end position, and whether the year's saving alone
// clears everything the household's goals still need.
export function projectYear({ income, baseSpent, monthlySaving, spendChange }) {
  const months = [];
  let runningSaved = 0;
  let runningLeft = 0;
  for (const label of YEAR_MONTHS) {
    const m = projectMonth(income, baseSpent, monthlySaving, spendChange, runningSaved, runningLeft);
    runningSaved = m.runningSaved;
    runningLeft = m.runningLeft;
    months.push({ label, ...m });
  }
  const goalsLeft = GOALS.reduce((s, g) => s + Math.max(0, g.target - g.saved), 0);
  const yearSaved = months.reduce((s, m) => s + m.saved, 0);
  const yearLeft = months.reduce((s, m) => s + m.left, 0);
  return {
    months,
    yearIncome: income * 12,
    yearSpent: months.reduce((s, m) => s + m.spent, 0),
    yearSaved,
    yearLeft,
    goalsLeft,
    goalsShortfall: Math.max(0, goalsLeft - yearSaved),
  };
}

// When each goal lands if the household put its whole monthly saving
// toward that one goal alone, starting from December. The label says
// so plainly — the goals share one savings pot in real life, so this
// is the fastest each one could land, not a promise for all four at
// once. A goal already funded lands "this month".
export function goalLandings(monthlySaving) {
  const save = Math.max(1, Math.round(Number(monthlySaving) || 0));
  return GOALS.map((g) => {
    const left = Math.max(0, g.target - g.saved);
    if (left === 0) return { name: g.name, left, months: 0, lands: "Already funded" };
    const months = Math.ceil(left / save);
    const lands = months <= 12 ? YEAR_MONTHS[months - 1] : "After Nov 2027 (" + months + " months)";
    return { name: g.name, left, months, lands };
  });
}

// Plain-English verdicts on the projection, from the live figures.
export function yearVerdicts(year, monthlySaving) {
  const lines = [];
  lines.push(
    "On this plan the household saves " + naira(year.yearSaved) + " across the year and leaves " +
      naira(year.yearLeft) + " unspent — " + naira(year.yearLeft + year.yearSaved) +
      " kept out of spending altogether.",
  );
  if (year.goalsShortfall > 0) {
    const car = GOALS.find((g) => g.id === "car");
    const carLeft = car ? Math.max(0, car.target - car.saved) : 0;
    lines.push(
      "The four goals still need " + naira(year.goalsLeft) + " between them, so one year of saving at " +
        naira(monthlySaving) + " a month does not clear them all — the " +
        naira(carLeft) + " Tokunbo car is the long one. It lands by saving for it alone, or by raising the monthly amount below.",
    );
  } else {
    lines.push(
      "One year of saving at " + naira(monthlySaving) + " a month clears everything the four goals still need (" +
        naira(year.goalsLeft) + ") — with room to spare.",
    );
  }
  lines.push(
    "December is the tightest month to watch: bills of " + naira(decemberBillsTotal()) +
      " land on top of Christmas, and the Detty December goal is due — the month is paid from the savings pot and the leftover, not from new spending.",
  );
  return lines;
}
