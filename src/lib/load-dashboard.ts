import { getSupabase } from "@/lib/supabase";
import { localDay, summarize } from "@/lib/dashboard";
import { addPaise } from "@/lib/currency";
import { getOwner, pages, readEntries } from "@/lib/transactions";

export async function loadDashboard(signal: AbortSignal) {
  const db = getSupabase();
  const owner = await getOwner();
  const today = localDay(new Date());
  const month = `${today.slice(0, 7)}-01`;
  const [entries, goals, budget] = await Promise.all([
    readEntries(owner, signal, today),
    pages<{ saved_paise: number }>((start, end) => db.from("savings_goals")
      .select("saved_paise").eq("user_id", owner).order("id").range(start, end).abortSignal(signal)),
    db.from("monthly_budgets").select("limit_paise").eq("user_id", owner).eq("month_start", month)
      .abortSignal(signal).maybeSingle<{ limit_paise: number }>(),
  ]);
  if (budget.error) throw new Error(budget.error.message);
  return {
    ...summarize(entries, today), month, budget: budget.data?.limit_paise ?? null,
    saved: goals.reduce((total, goal) => addPaise(total, goal.saved_paise), 0),
  };
}
