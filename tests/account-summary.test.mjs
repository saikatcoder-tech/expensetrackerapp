import assert from "node:assert/strict";
import test from "node:test";
import { accountFigures, parseOpeningBalance } from "../src/lib/account-summary.ts";

test("active balance stays exact, includes legacy entries and excludes archived and future accounts", () => {
  const accounts = [
    {id:"a",archived:false,opened_on:"2025-01-01"},
    {id:"b",archived:true,opened_on:"2025-01-01"},
    {id:"unassigned",archived:false,opened_on:"-infinity"},
    {id:"future",archived:false,opened_on:"2026-02-01"},
  ];
  const balances = [
    {account_id:"a",balance_paise:"9007199254740995"},
    {account_id:"b",balance_paise:"900"},
    {account_id:"unassigned",balance_paise:"-5"},
  ];
  const postings = [
    {account_id:"a",kind:"income",amount_paise:100},
    {account_id:"a",kind:"income",amount_paise:200},
    {account_id:"b",kind:"expense",amount_paise:25},
  ];
  const {total,cards}=accountFigures(accounts,postings,balances,"2026-01-31");
  assert.equal(total,"9007199254740990");
  assert.deepEqual(cards.map(({balance,income,expense})=>[balance,income,expense]),[
    ["9007199254740995","300","0"],["900","0","25"],["-5","0","0"],[undefined,"0","0"],
  ]);
  assert.throws(()=>accountFigures(accounts,postings,balances.slice(1),"2026-01-31"),/balances changed/);
});

test("opening balances allow exact negative and zero rupees but reject fractions of paise and overflow", () => {
  assert.equal(parseOpeningBalance("-90071992547409.91"),-Number.MAX_SAFE_INTEGER);
  assert.equal(parseOpeningBalance("0.00"),0);
  assert.equal(parseOpeningBalance("12.3"),1230);
  for (const input of ["","-","1.001","1e2","90071992547409.92"]) assert.throws(()=>parseOpeningBalance(input),/opening balance/i);
});
