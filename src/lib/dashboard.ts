import { addPaise } from "./currency.ts";

export type Entry = {
  id: string;
  kind: "income" | "expense";
  amount_paise: number;
  occurred_on: string;
  note: string | null;
  category: { name: string };
};

export function localDay(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function summarize(entries: Entry[], today: string) {
  const spending = new Map<string, number>();
  const month = today.slice(0, 7);
  let balance = 0, income = 0, expenses = 0;
  // The query supplies newest-first rows, with a stable tie-breaker for pagination.
  const recent: Entry[] = [];
  for (const row of entries) {
    if (row.occurred_on > today) continue;
    if (recent.length < 5) recent.push(row);
    const amount = row.amount_paise;
    balance = addPaise(balance, row.kind === "income" ? amount : -amount);
    if (!row.occurred_on.startsWith(month)) continue;
    if (row.kind === "income") income = addPaise(income, amount);
    else {
      expenses = addPaise(expenses, amount);
      spending.set(row.category.name, addPaise(spending.get(row.category.name) ?? 0, amount));
    }
  }
  return { balance, income, expenses, recent, spending: [...spending].sort((a, b) => b[1] - a[1]) };
}
