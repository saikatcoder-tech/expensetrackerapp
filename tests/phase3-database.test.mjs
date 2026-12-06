import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

// No URL, .env, network or shared database: each run boots PostgreSQL in memory.
test("migrate an existing ledger and exercise it as two authenticated owners", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const migrations = new URL("../supabase/migrations/", import.meta.url);
  const files = (await readdir(migrations)).filter(f => f.endsWith(".sql")).sort();
  const a = "00000000-0000-4000-8000-000000000001", b = "00000000-0000-4000-8000-000000000002";
  const q = (sql, args) => db.query(sql, args);
  const one = async (sql,args) => (await q(sql,args)).rows[0];
  const id = async (sql,args) => (await one(sql+" returning id",args)).id;
  const user = async uid => {
    await db.exec("reset role; set role authenticated");
    await q("select set_config('request.jwt.claim.sub',$1,false)",[uid]);
  };
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated,anon;`);
  await q("insert into auth.users values ($1),($2)",[a,b]);
  const migration = "20261206000000_financial_ledger.sql";
  for (const file of files.filter(f => f < migration)) await db.exec(await readFile(new URL(file,migrations),"utf8"));
  await user(a);
  const cat = await id("insert into categories(name) values('General')");
  const legacy = await id("insert into transactions(kind,amount_paise,category_id,note,occurred_on) values('income',125,$1,'Legacy','2024-01-01')",[cat]);
  const goal = await id("insert into savings_goals(name,target_paise,saved_paise) values('Reserve',5000,300)");
  await db.exec("reset role");
  await db.exec(await readFile(new URL(migration,migrations),"utf8"));
  await user(a);
  const summary = time => one("select * from financial_summary($1)",[time]);
  const at = "2024-02-02T10:00:00+05:30";
  const balance = async acct => (await one("select balance_paise from account_balances_at($1) where account_id=$2",[at,acct])).balance_paise;
  const account = (name,opening) => id("insert into financial_accounts(name,opening_balance_paise,account_type,opened_on) values($1,$2,'bank','2024-01-01')",[name,opening]);
  const entry = (account,kind,amount,category) => id(`insert into transactions(account_id,kind,amount_paise,category_id,title,occurred_on,occurred_time)
    values($1,$2,$3,$4,'Test entry','2024-02-02','09:00')`,[account,kind,amount,category]);
  assert.deepEqual(await one("select title,note,created_at=updated_at as same from transactions where id=$1",[legacy]),{title:"Legacy",note:"Legacy",same:true});
  const bank = await account("Bank",10000), cash = await account("Cash",500);
  const salary = await id("insert into categories(name,kind) values('Salary','income')");
  const earning = await entry(bank,"income",12345,salary);
  const expense = await entry(cash,"expense",225,cat);
  assert.equal((await one("select updated_at=created_at as same from transactions where id=$1",[expense])).same,true);
  await assert.rejects(entry(bank,"expense",5,salary),{code:"23503"});
  await assert.rejects(q("update categories set kind='expense' where id=$1",[salary]),{code:"23503"});
  const move = await id(`insert into account_transfers(source_account_id,destination_account_id,amount_paise,transferred_at)
    values($1,$2,2000,$3)`,[bank,cash,at]);
  await db.exec("reset role");
  for (const file of files.filter(f => f > migration)) await db.exec(await readFile(new URL(file,migrations),"utf8"));
  await user(a);
  assert.deepEqual(await one("select title,note from account_transfers where id=$1",[move]),{title:null,note:null});
  assert.equal((await one("select custom_type from financial_accounts where id=$1",[bank])).custom_type,null);
  await assert.rejects(q("delete from financial_accounts where id=$1",[bank]),{code:"23503"});
  const reserve = await id(`insert into financial_accounts(name,account_type,custom_type,opening_balance_paise,opened_on)
    values('Reserve','other','Gift card',-125,'2024-01-01')`);
  assert.equal(await balance(reserve),"-125");
  await q("update financial_accounts set custom_type='Prepaid card' where id=$1",[reserve]);
  assert.equal((await one("select custom_type from financial_accounts where id=$1",[reserve])).custom_type,"Prepaid card");
  await assert.rejects(q("update financial_accounts set account_type='bank' where id=$1",[reserve]),{code:"23514"});
  const transferOnly = await account("Transfer only",0);
  const linked = await id(`insert into account_transfers(source_account_id,destination_account_id,amount_paise,transferred_at)
    values($1,$2,50,$3)`,[bank,transferOnly,at]);
  await assert.rejects(q("delete from financial_accounts where id=$1",[transferOnly]),{code:"23503"});
  const activeTotal = async () => (await one(`select sum(b.balance_paise::numeric)::text as total from account_balances_at($1) b
    join financial_accounts a on a.id=b.account_id where not a.archived`,[at])).total;
  await q("update financial_accounts set archived=true where id=$1",[transferOnly]);
  assert.equal(await balance(transferOnly),"50");
  assert.equal(await activeTotal(),"22570");
  assert.equal((await one("select id from account_transfers where id=$1",[linked])).id,linked);
  await q("update financial_accounts set archived=false where id=$1",[transferOnly]);
  assert.equal(await activeTotal(),"22620");
  await q("delete from account_transfers where id=$1",[linked]);
  assert.equal((await q("delete from financial_accounts where id in ($1,$2) returning id",[transferOnly,reserve])).rows.length,2);
  const beforeMove = (await q("select account_id,balance_paise from account_balances_at($1)",["2024-02-02T09:59:59+05:30"])).rows;
  assert.equal(beforeMove.find(row => row.account_id === bank).balance_paise,"22345");
  assert.equal(beforeMove.find(row => row.account_id === cash).balance_paise,"275");
  assert.deepEqual(await summary(at),{total_balance_paise:"22745",month_income_paise:"12345",month_expense_paise:"225"});
  assert.deepEqual([await balance(bank),await balance(cash)],["20345","2275"]);
  assert.deepEqual(await summary("2024-02-02T08:59:59+05:30"),{total_balance_paise:"10625",month_income_paise:"0",month_expense_paise:"0"});
  await q("update account_transfers set amount_paise=1000,title='Rebalance',note='Move to cash' where id=$1",[move]);
  assert.deepEqual(await one("select title,note from account_transfers where id=$1",[move]),{title:"Rebalance",note:"Move to cash"});
  await assert.rejects(q("update account_transfers set title='  ' where id=$1",[move]),{code:"23514"});
  await assert.rejects(q(`insert into account_transfers(id,source_account_id,destination_account_id,amount_paise,transferred_at)
    values($1,$2,$3,1000,$4)`,[move,bank,cash,at]),{code:"23505"});
  await assert.rejects(q("update account_transfers set destination_account_id=source_account_id where id=$1",[move]),{code:"23514"});
  assert.deepEqual([await balance(bank),await balance(cash)],["21345","1275"]);
  assert.deepEqual(await summary(at),{total_balance_paise:"22745",month_income_paise:"12345",month_expense_paise:"225"});
  await q("delete from account_transfers where id=$1",[move]);
  await assert.rejects(q("delete from financial_accounts where id=$1",[cash]),{code:"23503"});
  assert.equal((await q("delete from financial_accounts where account_type='unassigned' returning id")).rows.length,0);
  assert.deepEqual([await balance(bank),await balance(cash)],["22345","275"]);
  await q("update transactions set account_id=$1,amount_paise=500,kind='income' where id=$2",[bank,expense]);
  assert.equal((await one("select updated_at>created_at as changed from transactions where id=$1",[expense])).changed,true);
  assert.deepEqual([await balance(bank),await balance(cash)],["22845","500"]);
  await q("delete from transactions where id=$1",[earning]);
  await q("update transactions set occurred_on='2024-03-01' where id=$1",[expense]);
  assert.deepEqual(await summary(at),{total_balance_paise:"10625",month_income_paise:"0",month_expense_paise:"0"});
  await q("update financial_accounts set archived=true where id=$1",[bank]);
  await assert.rejects(entry(bank,"income",20,cat),{code:"23514"});
  assert.equal(await balance(bank),"10000");
  assert.deepEqual(await summary("2024-01-31T18:30:00Z"),{total_balance_paise:"10625",month_income_paise:"0",month_expense_paise:"0"});
  assert.equal((await one("select total_balance_paise from financial_summary()")).total_balance_paise,"11125");
  const contribution = await id("insert into goal_contributions(goal_id,amount_paise) values($1,150)",[goal]);
  const saved = async () => (await one("select saved_paise::text as saved from savings_goals where id=$1",[goal])).saved;
  assert.equal(await saved(),"450");
  await q("update goal_contributions set amount_paise=200 where id=$1",[contribution]);
  assert.equal(await saved(),"500");
  await assert.rejects(q("update savings_goals set saved_paise=100 where id=$1",[goal]),{code:"23514"});
  await assert.rejects(q("update savings_goals set contributed_paise=0 where id=$1",[goal]),{code:"42501"});
  await q("delete from goal_contributions where id=$1",[contribution]);
  assert.equal(await saved(),"300");
  await assert.rejects(id("insert into ai_conversations(title) values('Test')"),{code:"42501"});
  await q("insert into user_preferences(save_ai_history) values(true)");
  const chat = await id("insert into ai_conversations(title) values('Test')");
  await q("insert into ai_messages(conversation_id,role,content) values($1,'user','Dummy message')",[chat]);
  await q("update user_preferences set save_ai_history=false");
  await assert.rejects(q("insert into ai_messages(conversation_id,role,content) values($1,'user','Disabled')",[chat]),{code:"42501"});
  await q("insert into monthly_budgets(month_start,limit_paise) values('2024-02-01',15000)");
  const cloudTables = ["transactions","financial_accounts","categories","monthly_budgets","savings_goals"];
  const snapshot = async () => Promise.all(cloudTables.map(async table =>
    (await q(`select to_jsonb(r) as record from public.${table} r order by to_jsonb(r)::text`)).rows));
  const original = await snapshot();
  assert.ok(original.every(rows => rows.length > 0));
  await user(b);
  // Unfiltered client reads must not expose the first session's rows.
  assert.deepEqual(await snapshot(), cloudTables.map(() => []));
  const bcat = await id("insert into categories(name) values('Other')");
  // Existing mobile clients can still create an entry without a title, time or account.
  await q("insert into transactions(kind,amount_paise,category_id,occurred_on) values('expense',1,$1,'2024-01-01')",[bcat]);
  assert.equal((await summary(at)).total_balance_paise,"-1");
  const bbank = await account("Other bank","9007199254740991");
  await account("Other cash","9007199254740991");
  assert.equal((await summary(at)).total_balance_paise,"18014398509481981");
  assert.equal((await q("select id from transactions where user_id=$1",[a])).rows.length,0);
  assert.equal((await q("update financial_accounts set archived=true where user_id=$1 returning id",[a])).rows.length,0);
  await assert.rejects(entry(cash,"income",1,bcat),{code:"23514"});
  await assert.rejects(entry(bbank,"income",1,cat),{code:"23503"});
  await assert.rejects(q("insert into account_transfers(source_account_id,destination_account_id,amount_paise) values($1,$2,9)",[bbank,cash]),{code:"23514"});
  await assert.rejects(q("insert into goal_contributions(goal_id,amount_paise) values($1,2)",[goal]),{code:"23503"});
  await q("insert into user_preferences(save_ai_history) values(true)");
  await assert.rejects(q("insert into ai_messages(conversation_id,role,content) values($1,'user','Other')",[chat]),{code:"23503"});
  for (const table of ["financial_accounts","account_transfers","goal_contributions","user_preferences","ai_conversations","ai_messages"]) {
    assert.equal((await q(`select * from public.${table} where user_id=$1`,[a])).rows.length,0);
    assert.equal((await one("select has_table_privilege('authenticated',$1,'TRUNCATE') as allowed",[table])).allowed,false);
  }
  await db.exec("reset role; set role anon");
  await assert.rejects(q("select * from financial_summary()"),{code:"42501"});
  await assert.rejects(q("select * from public.financial_accounts"),{code:"42501"});
  await user(a);
  assert.deepEqual(await snapshot(), original);
});
