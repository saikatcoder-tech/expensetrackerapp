import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { loadDashboard } from "@/lib/load-dashboard";
import { onTransactionChange } from "@/lib/transactions";

export function useDashboard(month: string) {
  const load = useCallback((signal: AbortSignal) => loadDashboard(month,signal), [month]);
  return useLedgerResource(load);
}

export function useLedgerResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [refreshing,setRefreshing] = useState(false);
  const active = useRef<AbortController | null>(null);
  const refresh = useCallback(() => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setRefreshing(true);
    setError("");
    load(controller.signal).then(result => {
      if (!controller.signal.aborted) setData(result);
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load your ledger.");
    }).finally(() => { if (!controller.signal.aborted) setRefreshing(false); });
  }, [load]);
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
