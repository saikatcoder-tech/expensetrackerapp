export function addPaise(left: number, right: number) {
  const total = left + right;
  if (!Number.isSafeInteger(total)) throw new RangeError("The total is outside the supported INR range.");
  return total;
}

const indianGrouping = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function formatINR(paise: number) {
  if (!Number.isSafeInteger(paise)) throw new RangeError("Invalid amount in paise.");
  const digits = String(Math.abs(paise)).padStart(3, "0");
  return `${paise < 0 ? "-" : ""}\u20b9${indianGrouping.format(Number(digits.slice(0, -2)))}.${digits.slice(-2)}`;
}
