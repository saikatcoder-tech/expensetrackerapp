import { addPaise } from "./currency.ts";

export function shiftMonth(month: string, offset: number) {
  const date = new Date(`${month}T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 10);
}

export function limitStatus(spent: number, limit: number) {
  if (spent > limit) return "Over limit";
  if (spent === limit) return "Limit reached";
  return spent / limit >= 0.8 ? "Approaching limit" : "On track";
}

export function compareSpending(rows: { occurred_on: string; category_id: string; amount_paise: number }[], month: string) {
  const current = new Map<string, number>();
  const previous = new Map<string, number>();
  let total = 0, prior = 0;
  for (const row of rows) {
    const inMonth = row.occurred_on >= month;
    const group = inMonth ? current : previous;
    group.set(row.category_id, addPaise(group.get(row.category_id) ?? 0, row.amount_paise));
    if (inMonth) total = addPaise(total, row.amount_paise);
    else prior = addPaise(prior, row.amount_paise);
  }
  return { current, previous, total, prior };
}

export function rupeeInput(paise: number) {
  const digits = String(paise).padStart(3, "0");
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
