import type { LedgerEntry } from "@/lib/ledger-input";
import { getSupabase } from "@/lib/supabase";

export type Category = { id: string; name: string };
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
  return pages<LedgerEntry>((start, end) => {
    const query = getSupabase().from("transactions")
      .select("id,kind,amount_paise,note,category_id,occurred_on,category:categories!inner(name)").eq("user_id", owner);
    if (through) query.lte("occurred_on", through);
    return query.order("occurred_on", { ascending: false }).order("created_at", { ascending: false }).order("id")
      .range(start, end).abortSignal(signal).returns<LedgerEntry[]>();
  });
}

export function readCategories(owner: string, signal: AbortSignal) {
  return pages<Category>((start, end) => getSupabase().from("categories").select("id,name").eq("user_id", owner)
    .order("name").order("id").range(start, end).abortSignal(signal));
}

export async function readLedger(signal: AbortSignal) {
  const owner = await getOwner();
  const db = getSupabase();
  const asOf = new Date().toISOString();
  const [entries, categories, accounts, balances] = await Promise.all([
    readEntries(owner, signal),
    readCategories(owner, signal),
    pages<{ id: string; name: string; account_type: string; archived: boolean }>((a,b) =>
      db.from("financial_accounts").select("id,name,account_type,archived").eq("user_id", owner)
        .order("name").order("id").range(a,b).abortSignal(signal)),
    pages<{ account_id: string; balance_paise: string }>((a,b) =>
      db.rpc("account_balances_at", { as_of: asOf }).order("account_id").range(a,b).abortSignal(signal)),
  ]);
  const byAccount = new Map(balances.map(row => [row.account_id, row.balance_paise]));
  return { owner, entries, categories, accounts: accounts.map(account => ({ ...account, balance: byAccount.get(account.id) })) };
}

export async function addCategory(owner: string, name: string) {
  const { data, error } = await getSupabase().from("categories").insert({ user_id: owner, name })
    .select("id,name").single<Category>();
  if (error) throw new Error(error.message);
  return data;
}

const listeners = new Set<() => void>();
export function onTransactionChange(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export async function saveEntry(owner: string, input: TransactionInput, id?: string) {
  const table = getSupabase().from("transactions");
  const query = id ? table.update(input).eq("user_id", owner).eq("id", id) : table.insert({ ...input, user_id: owner });
  const { error } = await query.select("id").single();
  if (error) throw new Error(error.message);
  listeners.forEach(notify => notify());
}

export async function deleteEntry(owner: string, id: string) {
  const { error } = await getSupabase().from("transactions").delete().eq("user_id", owner).eq("id", id).select("id").single();
  if (error) throw new Error(error.message);
  listeners.forEach(notify => notify());
}

export async function changeTransfer(owner: string, id: string, changes?: {
  amount_paise: number; source_account_id: string; destination_account_id: string; transferred_at: string;
}) {
  const table = getSupabase().from("account_transfers");
  const query = changes ? table.update(changes) : table.delete();
  const { error } = await query.eq("user_id",owner).eq("id",id).select("id").single();
  if (error) throw new Error(error.message);
  listeners.forEach(notify => notify());
}
