import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Text } from "react-native";
import { getOwner, readCategories, type Category } from "@/lib/transactions";
import { LedgerAction } from "@/components/ledger-action";
import { usePalette } from "@/hooks/use-palette";

type Data = { owner: string; categories: Category[] };
export function CategoryLoader({ children }: { children: (data: Data, append: (item: Category) => void) => ReactNode }) {
  const colors = usePalette();
  const [data, setData] = useState<Data>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const owner = await getOwner();
      const categories = await readCategories(owner, controller.signal);
      if (!controller.signal.aborted) setData({ owner, categories });
    }
    load().catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load categories.");
    });
    return () => controller.abort();
  }, [attempt]);
  if (error) return <><Text accessibilityRole="alert" style={{ color: colors.expenseText }}>{error}</Text>
    <LedgerAction label="Try again" onPress={() => { setError(""); setAttempt(n => n + 1); }} /></>;
  if (!data) return <ActivityIndicator accessibilityLabel="Loading categories" color={colors.ink} />;
  return children(data, item => setData(current => current && { ...current, categories: [...current.categories, item] }));
}
