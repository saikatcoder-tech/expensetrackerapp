import { getSupabase } from "@/lib/supabase";
import { getOwner, pages } from "@/lib/transactions";
import { dashboardFeed, type Posting, type Transfer, type AccountLabel } from "@/lib/dashboard-feed";
import { shiftMonth } from "@/lib/planning-math";

export function readMonthPostings(owner: string, month: string, signal: AbortSignal, accountId?: string) {
  const db = getSupabase(), next = shiftMonth(month,1);
  return pages<Posting>((a,b) => {
    const query = db.from("transactions")
      .select("id,title,kind,amount_paise,note,occurred_on,occurred_time,category_id,account_id,category:categories!inner(name)")
      .eq("user_id",owner).gte("occurred_on",month).lt("occurred_on",next);
    if (accountId) query.eq("account_id",accountId);
    return query.order("occurred_on",{ascending:false}).order("occurred_time",{ascending:false}).order("id")
      .range(a,b).abortSignal(signal).returns<Posting[]>();
  });
}

export function readMonthTransfers(owner: string, month: string, signal: AbortSignal, accountId?: string) {
  const db = getSupabase(), next = shiftMonth(month,1);
  return pages<Transfer>((a,b) => {
    const query = db.from("account_transfers")
      .select("id,source_account_id,destination_account_id,amount_paise,transferred_at,title,note").eq("user_id",owner)
      .gte("transferred_at",`${month}T00:00:00+05:30`).lt("transferred_at",`${next}T00:00:00+05:30`);
    if (accountId) query.or(`source_account_id.eq.${accountId},destination_account_id.eq.${accountId}`);
    return query.order("transferred_at",{ascending:false}).order("id").range(a,b).abortSignal(signal);
  });
}

export function readCurrentBalances(asOf: string, signal: AbortSignal) {
  return pages<{account_id:string;balance_paise:string}>((a,b) => getSupabase().rpc("account_balances_at",{as_of:asOf})
    .order("account_id").range(a,b).abortSignal(signal));
}

export async function loadDashboard(month: string, signal: AbortSignal) {
  const db = getSupabase(), owner = await getOwner();
  const [postings, transfers, accounts, balances] = await Promise.all([
    readMonthPostings(owner,month,signal),
    readMonthTransfers(owner,month,signal),
    pages<AccountLabel>((a,b) => db.from("financial_accounts").select("id,name,archived,opened_on").eq("user_id",owner)
      .order("id").range(a,b).abortSignal(signal)),
    readCurrentBalances(new Date().toISOString(),signal),
  ]);
  return { owner, accounts, ...dashboardFeed(postings,transfers,accounts,balances) };
}
