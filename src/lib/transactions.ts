import type { LedgerEntry } from "@/lib/ledger-input";
import { getSupabase } from "@/lib/supabase";
import type { Database } from "@/lib/database.types";
import type { Posting } from "@/lib/dashboard-feed";

export type Category = { id: string; name: string; kind?: "income" | "expense" | "both" };
type Tables = Database["public"]["Tables"];
export const unassignedAccount = "00000000-0000-0000-0000-000000000000";
export type TransferInput = Pick<Tables["account_transfers"]["Row"], "amount_paise" | "source_account_id" | "destination_account_id" | "transferred_at" | "title" | "note">;
export type TransactionInput = Pick<LedgerEntry, "kind" | "amount_paise" | "note" | "category_id" | "occurred_on"> & {
  title?: string; account_id?: string; occurred_time?: string;
};

export async function getOwner() {
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error("Sign in to access your ledger.");
  return data.session.user.id;
}

// A project's Supabase row cap can be smaller than the requested page size.
export async function pages<T>(read: (start: number, end: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const rows: T[] = [];
  while (true) {
    const { data, error } = await read(rows.length, rows.length + 499);
    if (error) throw new Error(error.message);
    if (!data) throw new Error("The database returned no response.");
    if (!data.length) return rows;
    rows.push(...data);
  }
}

export function readEntries(owner: string, signal: AbortSignal, through?: string) {
  return pages<Posting>((start, end) => {
    const query = getSupabase().from("transactions")
      .select("id,kind,amount_paise,note,title,category_id,account_id,occurred_on,occurred_time,category:categories!inner(name)").eq("user_id", owner);
    if (through) query.lte("occurred_on", through);
    return query.order("occurred_on", { ascending: false }).order("created_at", { ascending: false }).order("id")
      .range(start, end).abortSignal(signal).returns<Posting[]>();
  });
}

export function readCategories(owner: string, signal: AbortSignal) {
  return pages<Category>((start, end) => getSupabase().from("categories").select("id,name,kind").eq("user_id", owner)
    .order("name").order("id").range(start, end).abortSignal(signal));
}

export function readAccounts(owner: string, signal: AbortSignal) {
  return pages((a,b) => getSupabase().from("financial_accounts").select("id,name,account_type,archived,opened_on").eq("user_id", owner)
    .order("name").order("id").range(a,b).abortSignal(signal));
}

export async function addQuickAccount(owner: string, name: string, account_type: "cash" | "bank" | "wallet" | "credit" | "other", opened_on: string) {
  const { data, error } = await getSupabase().from("financial_accounts").insert({ user_id: owner, name, account_type, opened_on })
    .select("id,name,archived,opened_on").single();
  if (error) throw new Error(error.message);
  listeners.forEach(notify => notify());
  return data;
}

export async function readLedger(signal: AbortSignal) {
  const owner = await getOwner();
  const db = getSupabase();
  const asOf = new Date().toISOString();
  const [entries, categories, accounts, balances] = await Promise.all([
    readEntries(owner, signal),
    readCategories(owner, signal),
    readAccounts(owner, signal),
    pages<{ account_id: string; balance_paise: string }>((a,b) =>
      db.rpc("account_balances_at", { as_of: asOf }).order("account_id").range(a,b).abortSignal(signal)),
  ]);
  const byAccount = new Map(balances.map(row => [row.account_id, row.balance_paise]));
  return { owner, entries, categories, accounts: accounts.map(account => ({ ...account, balance: byAccount.get(account.id) })) };
}

export async function addCategory(owner: string, name: string) {
  const { data, error } = await getSupabase().from("categories").insert({ user_id: owner, name })
    .select("id,name,kind").single<Category>();
  if (error) throw new Error(error.message);
  return data;
}

const listeners = new Set<() => void>();
export function onTransactionChange(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export async function saveEntry(owner: string, input: TransactionInput, id?: string, createId?: string) {
  const table = getSupabase().from("transactions");
  const query = id ? table.update(input).eq("user_id", owner).eq("id", id) : table.insert({ ...input, user_id: owner, id: createId });
  const { error } = await query.select("id").single();
  if (error) throw new Error(error.code === "23505" && createId ? "This entry was already saved. Close the form and refresh your dashboard." : error.message);
  listeners.forEach(notify => notify());
}

export async function deleteEntry(owner: string, id: string) {
  const { error } = await getSupabase().from("transactions").delete().eq("user_id", owner).eq("id", id).select("id").single();
  if (error) throw new Error(error.message);
  listeners.forEach(notify => notify());
}

export async function createTransfer(owner: string, id: string, input: TransferInput) {
  const { error } = await getSupabase().from("account_transfers").insert({ ...input, id, user_id: owner }).select("id").single();
  if (error) throw new Error(error.code === "23505" ? "This transfer was already saved. Close the form and refresh your dashboard." : error.message);
  listeners.forEach(notify => notify());
}

export async function changeTransfer(owner: string, id: string, changes?: TransferInput) {
  const table = getSupabase().from("account_transfers");
  const query = changes ? table.update(changes) : table.delete();
  const { error } = await query.eq("user_id",owner).eq("id",id).select("id").single();
  if (error) throw new Error(error.message);
  listeners.forEach(notify => notify());
}
