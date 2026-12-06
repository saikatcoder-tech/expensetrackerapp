import assert from "node:assert/strict";
import test from "node:test";
import { filterEntries, parseAmount, validDate } from "../src/lib/ledger-input.ts";

test("converts rupees to exact, positive, safe integer paise", () => {
  assert.equal(parseAmount(" 1.15 "), 115);
  assert.equal(parseAmount("0.01"), 1);
  assert.equal(parseAmount("90071992547409.91"), Number.MAX_SAFE_INTEGER);
  for (const invalid of ["0", "-3", "1.155", "1e2", "", "90071992547409.92"]) {
    assert.throws(() => parseAmount(invalid));
  }
});

test("rejects rolled-over dates and filters inclusively with case-insensitive search", () => {
  assert.equal(validDate("2024-02-29"), true);
  assert.equal(validDate("2026-02-29"), false);
  const base = { category_id: "travel", category: { name: "Travel" }, kind: "expense", note: "Metro ticket" };
  const rows = ["2026-11-30", "2026-12-01", "2026-12-02"].map(occurred_on => ({ ...base, occurred_on }));
  assert.deepEqual(filterEntries(rows, " mETro ", "travel", "2026-12-01", "2026-12-01"), [rows[1]]);
  assert.deepEqual(filterEntries(rows, "travel", "food", "", ""), []);
});
