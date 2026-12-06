import assert from "node:assert/strict";
import { formatINR } from "../src/lib/currency.ts";
import test from "node:test";
import { summarize } from "../src/lib/dashboard.ts";

function entry(id, kind, amount_paise, occurred_on, name) {
  return { id, kind, amount_paise, occurred_on, note: null, category: { name } };
}

test("separates lifetime balance from month-to-date flow and ranks expense categories", () => {
  const entries = [
    entry("future", "income", 9000, "2027-01-22", "Salary"),
    entry("1", "income", 1000, "2027-01-21", "Salary"),
    entry("2", "expense", 120, "2027-01-20", "Travel"),
    entry("3", "expense", 150, "2027-01-19", "Food"),
    entry("4", "expense", 80, "2027-01-01", "Travel"),
    entry("5", "expense", 2000, "2026-12-31", "Food"),
    entry("6", "income", 500, "2026-12-30", "Salary"),
  ];
  const result = summarize(entries, "2027-01-21");
  assert.equal(result.balance, -850);
  assert.equal(result.income, 1000);
  assert.equal(result.expenses, 350);
  assert.deepEqual(result.spending, [["Travel", 200], ["Food", 150]]);
  assert.deepEqual(result.recent.map(row => row.id), ["1", "2", "3", "4", "5"]);
});

test("preserves the last paisa of large amounts and rejects unrepresentable totals", () => {
  assert.match(formatINR(Number.MAX_SAFE_INTEGER), /\.91$/);
  assert.equal(formatINR(-1), "-₹0.01");
  const rows = [Number.MAX_SAFE_INTEGER, 1].map((n,i) => entry(String(i), "income", n, "2026-12-01", "Income"));
  assert.throws(() => summarize(rows, "2026-12-05"), RangeError);
});
