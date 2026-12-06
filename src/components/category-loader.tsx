import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Text } from "react-native";
import { getOwner, readAccounts, readCategories, type Category } from "@/lib/transactions";
import { LedgerAction } from "@/components/ledger-action";
import { usePalette } from "@/hooks/use-palette";

type Data = { owner: string; categories: Category[]; accounts: Awaited<ReturnType<typeof readAccounts>> };
export function CategoryLoader({ children, includeAccounts = false }: { includeAccounts?: boolean; children: (data: Data, append: (item: Category) => void) => ReactNode }) {
  const colors = usePalette();
  const [data, setData] = useState<Data>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const owner = await getOwner();
      const [categories, accounts] = await Promise.all([readCategories(owner, controller.signal),
        includeAccounts ? readAccounts(owner, controller.signal) : []]);
      if (!controller.signal.aborted) setData({ owner, categories, accounts });
    }
    load().catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load categories.");
    });
    return () => controller.abort();
  }, [attempt, includeAccounts]);
  if (error) return <><Text accessibilityRole="alert" style={{ color: colors.expenseText }}>{error}</Text>
    <LedgerAction label="Try again" onPress={() => { setError(""); setAttempt(n => n + 1); }} /></>;
  if (!data) return <ActivityIndicator accessibilityLabel="Loading categories" color={colors.ink} />;
  return children(data, item => setData(current => current && { ...current, categories: [...current.categories, item] }));
}
