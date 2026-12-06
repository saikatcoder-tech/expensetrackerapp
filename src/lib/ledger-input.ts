import type { Entry } from "./dashboard";

export type LedgerEntry = Entry & { category_id: string };

export function parseAmount(value: string) {
  const text = value.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) throw new Error("Enter a positive rupee amount with up to two decimal places.");
  const [whole, fraction = ""] = text.split(".");
  const paise = Number(whole + fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(paise) || paise < 1) throw new Error("Amount must be positive and within the supported range.");
  return paise;
}

export function validDate(text: string) {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

export function filterEntries(rows: LedgerEntry[], text: string, category: string, from: string, to: string) {
  const term = text.trim().toLowerCase();
  return rows.filter(row => (!category || category === row.category_id)
    && (!from || row.occurred_on >= from) && (!to || row.occurred_on <= to)
    && `${row.note ?? ""} ${row.category.name} ${row.kind}`.toLowerCase().includes(term));
}
