import { getSupabase } from "@/lib/supabase";
import { getOwner, notifyLedgerChange, pages } from "@/lib/transactions";
import { readCurrentBalances, readMonthPostings, readMonthTransfers } from "@/lib/load-dashboard";
import { dashboardFeed, indiaStamp } from "@/lib/dashboard-feed";
import { accountFigures } from "@/lib/account-summary";
import type { Database } from "@/lib/database.types";

type AccountRow = Database["public"]["Tables"]["financial_accounts"]["Row"];
export type AccountInput = Pick<AccountRow,"name"|"account_type"|"custom_type"|"opening_balance_paise"|"colour"|"icon">;
const accountFields = "id,name,account_type,custom_type,colour,icon,opening_balance_paise,opened_on,archived";
export const accountTypes = { bank: "Bank account", cash: "Cash wallet", wallet: "Digital wallet", credit: "Credit account", other: "Custom", unassigned: "Unassigned" };
export type FinancialAccount = Pick<AccountRow, "id"|"opened_on"|"archived"> & AccountInput;
export type AccountCardData = FinancialAccount & { balance?: string; income: string; expense: string };

export function currentLedgerMonth() {
  return indiaStamp(new Date().toISOString()).day.slice(0,7) + "-01";
}

export async function loadAccounts(month: string, signal: AbortSignal, accountId?: string) {
  const owner = await getOwner();
  const db = getSupabase(), asOf = new Date().toISOString();
  const [accounts, postings, balances, transfers] = await Promise.all([
    pages((a,b) => db.from("financial_accounts").select(accountFields).eq("user_id",owner)
      .order("name").order("id").range(a,b).abortSignal(signal)),
    readMonthPostings(owner,month,signal,accountId),
    readCurrentBalances(asOf,signal),
    accountId ? readMonthTransfers(owner,month,signal,accountId) : [],
  ]);
  const { cards, total } = accountFigures(accounts,postings,balances,indiaStamp(asOf).day);
  return { owner, cards, total, rows: accountId ? dashboardFeed(postings,transfers,accounts,balances).rows : [] };
}

export async function saveAccount(owner: string, id: string, input: AccountInput, openedOn?: string) {
  const table = getSupabase().from("financial_accounts");
  const { error } = await (openedOn
    ? table.insert({ ...input, user_id: owner, id, opened_on: openedOn })
    : table.update(input).eq("user_id",owner).eq("id",id)).select("id").single();
  if (error) throw new Error(openedOn && error.code === "23505"
    ? "An account from this form was already saved. Close the form and refresh Accounts." : error.message);
  notifyLedgerChange();
}

export async function manageAccount(owner: string, id: string, action: "archive"|"restore"|"delete") {
  const table = getSupabase().from("financial_accounts");
  const { error } = await (action === "delete" ? table.delete() : table.update({ archived: action === "archive" }))
    .eq("user_id",owner).eq("id",id).select("id").single();
  if (error) throw new Error(action === "delete" && error.code === "23503"
    ? "This account has transactions or transfers. Archive it to keep its history." : error.message);
  notifyLedgerChange();
}
