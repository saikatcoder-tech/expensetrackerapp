import test from "node:test";
import assert from "node:assert/strict";
import { compareSpending, limitStatus, shiftMonth, rupeeInput } from "../src/lib/planning-math.ts";

test("warning boundaries use actual paise, not a rounded percentage", () => {
  assert.deepEqual([7999, 8000, 9999, 10000, 10001].map(n => limitStatus(n, 10000)),
    ["On track", "Approaching limit", "Approaching limit", "Limit reached", "Over limit"]);
});

test("monthly comparison separates categories across a year boundary", () => {
  const month = "2027-01-01";
  assert.equal(shiftMonth(month, -1), "2026-12-01");
  assert.equal(shiftMonth("2024-02-01", 1), "2024-03-01");
  const result = compareSpending([
    { occurred_on: "2026-12-31", category_id: "food", amount_paise: 380 },
    { occurred_on: month, category_id: "food", amount_paise: 45 },
    { occurred_on: month, category_id: "travel", amount_paise: 99 },
  ], month);
  assert.equal(result.total, 144);
  assert.equal(result.prior, 380);
  assert.equal(result.current.get("food"), 45);
  assert.equal(result.previous.has("travel"), false);
  assert.equal(rupeeInput(5), "0.05");
});
