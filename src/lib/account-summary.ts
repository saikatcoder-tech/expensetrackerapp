import type { Posting } from "./dashboard-feed";

export function accountFigures<T extends { id: string; archived: boolean; opened_on: string }>(
  accounts: T[], postings: Posting[], balances: { account_id: string; balance_paise: string }[], today: string,
) {
  const byAccount = new Map(balances.map(row => [row.account_id, row.balance_paise]));
  const flows = new Map<string, { income: bigint; expense: bigint }>();
  for (const row of postings) {
    const value = flows.get(row.account_id) ?? { income: 0n, expense: 0n };
    value[row.kind] += BigInt(row.amount_paise);
    flows.set(row.account_id, value);
  }
  let total = 0n;
  const cards = accounts.map(account => {
    const balance = byAccount.get(account.id);
    if (balance === undefined && account.opened_on <= today) {
      throw new Error("Account balances changed while loading. Refresh to try again.");
    }
    if (!account.archived && balance !== undefined) total += BigInt(balance);
    const flow = flows.get(account.id);
    return { ...account, balance, income: (flow?.income ?? 0n).toString(), expense: (flow?.expense ?? 0n).toString() };
  });
  return { cards, total: total.toString() };
}

export function parseOpeningBalance(value: string) {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) throw new Error("Enter an opening balance with up to two decimal places (negative and zero are allowed).");
  const paise = Number(match[1] + match[2] + (match[3] ?? "").padEnd(2, "0"));
  if (!Number.isSafeInteger(paise)) throw new Error("Opening balance is outside the supported range.");
  return paise || 0;
}
