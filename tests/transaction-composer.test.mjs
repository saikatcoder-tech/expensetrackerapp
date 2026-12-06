import test from "node:test";
import assert from "node:assert/strict";
import { ledgerTimestamp, transferAccounts } from "../src/lib/ledger-input.ts";

test("transfer inputs reject a missing or repeated account and preserve the IST time", () => {
  assert.throws(()=>transferAccounts("bank",""),/Choose a source/);
  assert.throws(()=>transferAccounts("bank","bank"),/different accounts/);
  assert.deepEqual(transferAccounts("bank","wallet"),{source_account_id:"bank",destination_account_id:"wallet"});
  assert.equal(ledgerTimestamp("2026-12-06","09:01"),"2026-12-06T09:01:00+05:30");
  assert.equal(ledgerTimestamp("2026-12-06","09:01:01.000123"),"2026-12-06T09:01:01.000123+05:30");
  assert.throws(()=>ledgerTimestamp("2026-02-29","09:01"),/valid date/);
  assert.throws(()=>ledgerTimestamp("2026-12-06","24:00"),/valid 24-hour time/);
});
