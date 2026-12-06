import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { loadDashboard } from "@/lib/load-dashboard";
import { onTransactionChange } from "@/lib/transactions";

export function useDashboard(month: string) {
  const [data, setData] = useState<Awaited<ReturnType<typeof loadDashboard>>>();
  const [error, setError] = useState("");
  const [refreshing,setRefreshing] = useState(false);
  const active = useRef<AbortController | null>(null);
  const refresh = useCallback(() => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setRefreshing(true);
    setError("");
    loadDashboard(month,controller.signal).then(result => {
      if (!controller.signal.aborted) setData(result);
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load your dashboard.");
    }).finally(() => { if (!controller.signal.aborted) setRefreshing(false); });
  }, [month]);
  useFocusEffect(useCallback(() => {
    refresh();
    const unsubscribe = onTransactionChange(refresh);
    return () => {
      unsubscribe();
      active.current?.abort();
    };
  }, [refresh]));
  return { data, error, refresh, refreshing };
}
