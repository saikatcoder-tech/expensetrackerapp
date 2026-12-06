import test from "node:test";
import assert from "node:assert/strict";
import { dashboardFeed, feedSections, indiaStamp } from "../src/lib/dashboard-feed.ts";

test("active balance is exact, monthly activity retains archived entries, and transfers are not income",()=>{
  const accounts=[{id:"a",name:"Bank",archived:false},{id:"b",name:"Wallet",archived:true}];
  const posting={id:"p",title:"Lunch",kind:"expense",amount_paise:5025,note:null,category_id:"c",
    category:{name:"Food"},account_id:"b",occurred_on:"2026-01-01",occurred_time:"00:00:00"};
  const transfer={id:"t",source_account_id:"a",destination_account_id:"b",amount_paise:30000,transferred_at:"2025-12-31T18:30:00.000001Z",
    title:"Rebalance",note:"Cash reserve"};
  const feed=dashboardFeed([posting,{...posting,id:"salary",kind:"income",amount_paise:20000,occurred_on:"2026-01-02",title:"Salary"}],
    [transfer],accounts,[{account_id:"a",balance_paise:"9007199254740993"},{account_id:"b",balance_paise:"50000"}]);
  assert.deepEqual([feed.balance,feed.income,feed.expense],["9007199254740993","20000","5025"]);
  assert.deepEqual(feedSections(feed.rows,"","all").map(s=>[s.title,s.data.map(r=>r.key)]),
    [["2026-01-02",["p:salary"]],["2026-01-01",["t:t","p:p"]]]);
  assert.deepEqual(feedSections(feed.rows,"bank","transfer")[0].data.map(r=>r.account),["Bank → Wallet"]);
  assert.equal(feedSections(feed.rows,"cash reserve","all")[0].data[0].title,"Rebalance");
  assert.equal(feedSections(feed.rows,"absent","all").length,0);
  assert.equal(indiaStamp("2025-12-31T18:29:59.999999Z").day,"2025-12-31");
});
