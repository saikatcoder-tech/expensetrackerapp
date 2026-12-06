import type { LedgerEntry } from "./ledger-input";

export type Posting = LedgerEntry & { title: string; account_id: string; occurred_time: string };
export type Transfer = { id: string; source_account_id: string; destination_account_id: string; amount_paise: number; transferred_at: string;
  title: string | null; note: string | null };
export type AccountLabel = { id: string; name: string; archived: boolean; opened_on?: string };
export type FeedRow = {
  key: string; day: string; time: string; kind: "income" | "expense" | "transfer";
  title: string; category: string; account: string; amount: number;
} & ({ posting: Posting; transfer?: never } | { posting?: never; transfer: Transfer });

// The database ledger uses Asia/Kolkata, including when the phone is travelling.
export function indiaStamp(instant: string) {
  const ms = Date.parse(instant);
  const local = new Date(ms + 330 * 60000).toISOString();
  const fraction = instant.match(/:\d\d\.(\d+)/)?.[1] ?? "";
  return { day: local.slice(0,10), time: local.slice(11,19) + "." + fraction.padEnd(6,"0") };
}

export function dashboardFeed(postings: Posting[], transfers: Transfer[], accounts: AccountLabel[],
  balances: { account_id: string; balance_paise: string }[]) {
  const names = new Map(accounts.map(a => [a.id,a.name]));
  function accountName(id: string) {
    const name = names.get(id);
    if (!name) throw new Error("Account list changed while loading. Refresh the dashboard.");
    return name;
  }
  const active = new Set(accounts.filter(a => !a.archived).map(a => a.id));
  const balance = balances.reduce((sum,row) => active.has(row.account_id) ? sum + BigInt(row.balance_paise) : sum, BigInt(0));
  let income = BigInt(0), expense = BigInt(0);
  const rows: FeedRow[] = postings.map(p => {
    if (p.kind === "income") income += BigInt(p.amount_paise); else expense += BigInt(p.amount_paise);
    return { key: `p:${p.id}`, posting: p, day: p.occurred_on, time: p.occurred_time, kind: p.kind,
      title: p.title, category: p.category.name, account: accountName(p.account_id), amount: p.amount_paise };
  });
  for (const t of transfers) rows.push({ key: `t:${t.id}`, transfer: t, ...indiaStamp(t.transferred_at),
    kind: "transfer", title: t.title ?? "Account transfer", category: "Transfer",
    account: `${accountName(t.source_account_id)} → ${accountName(t.destination_account_id)}`, amount: t.amount_paise });
  const sortTime = (value: string) => value.slice(0,8) + (value.split(".")[1] ?? "").padEnd(6,"0");
  rows.sort((a,b) => b.day.localeCompare(a.day) || sortTime(b.time).localeCompare(sortTime(a.time)) || a.key.localeCompare(b.key));
  return { balance: balance.toString(), income: income.toString(), expense: expense.toString(), rows };
}

export function feedSections(rows: FeedRow[], search: string, kind: FeedRow["kind"] | "all") {
  const term = search.trim().toLowerCase();
  const groups = new Map<string, FeedRow[]>();
  for (const row of rows) {
    if (kind !== "all" && row.kind !== kind) continue;
    if (term && !`${row.title} ${row.category} ${row.account} ${row.posting?.note ?? row.transfer?.note ?? ""}`.toLowerCase().includes(term)) continue;
    if (!groups.has(row.day)) groups.set(row.day, []);
    groups.get(row.day)!.push(row);
  }
  return Array.from(groups, ([title,data]) => ({ title,data }));
}
