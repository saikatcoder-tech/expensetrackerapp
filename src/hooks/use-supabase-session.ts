import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";
import { getSupabase } from "@/lib/supabase";

export function useSupabaseSession() {
  const [session, setSession] = useState<Session | null>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  function retry() {
    setSession(undefined);
    setError("");
    setAttempt(n => n + 1);
  }
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    async function restore() {
      const { auth } = getSupabase();
      const { error: storageError } = await auth.getSession();
      if (storageError) throw storageError;
      if (!active) return;
      // INITIAL_SESSION supplies the current snapshot before subsequent updates.
      const { data: { subscription } } = auth.onAuthStateChange((_event, next) => {
        if (active) setSession(next);
      });
      unsubscribe = () => subscription.unsubscribe();
      if (Platform.OS === "web") return;

      function onStateChange(state: typeof AppState.currentState) {
        if (state === "active") void auth.startAutoRefresh();
        else void auth.stopAutoRefresh();
      }
      onStateChange(AppState.currentState);
      const listener = AppState.addEventListener("change", onStateChange);
      unsubscribe = () => {
        subscription.unsubscribe();
        listener.remove();
        void auth.stopAutoRefresh();
      };
    }
    void restore().catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : "Unable to restore your session. Restart Expo and try again.");
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [attempt]);
  return { session, error, retry };
}
