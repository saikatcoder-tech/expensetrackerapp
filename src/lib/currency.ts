export { addPaise, formatINR } from "../../supabase/functions/_shared/money.ts";

export function formatExactINR(paise: string) {
  if (!/^-?\d+$/.test(paise)) throw new Error("Invalid account balance from Supabase.");
  const digits = paise.replace(/^-/, "").padStart(3, "0");
  return `${paise.startsWith("-") ? "-" : ""}\u20b9${BigInt(digits.slice(0,-2)).toLocaleString("en-IN")}.${digits.slice(-2)}`;
}
