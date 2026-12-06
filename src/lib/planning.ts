import { getSupabase } from "@/lib/supabase";
import { getOwner, pages, type Category } from "@/lib/transactions";
import { localDay } from "@/lib/dashboard";
import { compareSpending, shiftMonth } from "@/lib/planning-math";
import type { Database } from "@/lib/database.types";

type Tables = Database["public"]["Tables"];
export type Goal = Tables["savings_goals"]["Row"];
export type GoalInput = Pick<Goal, "name" | "saved_paise" | "target_paise" | "target_date">;

export async function loadPlanning(month: string, signal: AbortSignal) {
  const owner = await getOwner();
  const db = getSupabase();
  const [budget, limits, categories, goals, expenses] = await Promise.all([
    db.from("monthly_budgets").select("limit_paise").eq("user_id", owner).eq("month_start", month).abortSignal(signal).maybeSingle(),
    pages<Pick<Tables["category_limits"]["Row"], "category_id" | "limit_paise">>((a,b) => db.from("category_limits")
      .select("category_id,limit_paise").eq("user_id", owner).eq("month_start", month).order("category_id").range(a,b).abortSignal(signal)),
    pages<Category>((a,b) => db.from("categories").select("id,name").eq("user_id", owner).order("name").order("id").range(a,b).abortSignal(signal)),
    pages<Goal>((a,b) => db.from("savings_goals").select("*").eq("user_id", owner).order("name").order("id").range(a,b).abortSignal(signal)),
    pages<{ occurred_on: string; category_id: string; amount_paise: number }>((a,b) => db.from("transactions")
      .select("occurred_on,category_id,amount_paise").eq("user_id", owner).eq("kind", "expense")
      .gte("occurred_on", shiftMonth(month, -1)).lt("occurred_on", shiftMonth(month, 1)).lte("occurred_on", localDay(new Date()))
      .order("id").range(a,b).abortSignal(signal)),
  ]);
  if (budget.error) throw new Error(budget.error.message);
  return { owner, month, budget: budget.data?.limit_paise ?? null, limits, categories, goals, ...compareSpending(expenses, month) };
}
export type Plan = Awaited<ReturnType<typeof loadPlanning>>;

// A null amount explicitly removes the selected limit; zero is never a budget.
export async function writeLimit(plan: Plan, category: string, amount: number | null) {
  const db = getSupabase();
  const key = { user_id: plan.owner, month_start: plan.month };
  const query = category
    ? amount === null ? db.from("category_limits").delete().match({ ...key, category_id: category })
      : db.from("category_limits").upsert({ ...key, category_id: category, limit_paise: amount })
    : amount === null ? db.from("monthly_budgets").delete().match(key)
      : db.from("monthly_budgets").upsert({ ...key, limit_paise: amount });
  const { error } = await query.select("month_start").single();
  if (error) throw new Error(error.message);
}

export async function writeGoal(owner: string, input: GoalInput | null, id?: string) {
  const table = getSupabase().from("savings_goals");
  if (!input && !id) throw new Error("Select a goal to delete.");
  const query = id ? (input ? table.update(input) : table.delete()).match({ id, user_id: owner })
    : table.insert({ ...input!, user_id: owner });
  const { error } = await query.select("id").single();
  if (error) throw new Error(error.message);
}
