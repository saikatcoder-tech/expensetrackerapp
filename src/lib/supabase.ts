import { createClient } from "@supabase/supabase-js";
import { sessionStorage } from "./session-storage";
import type { Database } from "@/lib/database.types";

let client: ReturnType<typeof createClient<Database>> | undefined;
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function publicConfig() {
  if (!url || !key) {
    throw new Error("Set the Supabase URL and publishable key in .env.local first.");
  }
  return { url, key };
}

export function createRecoveryClient() {
  const { url, key } = publicConfig();
  return createClient<Database>(url, key, { auth: {
    storageKey: "pocket-ledger-recovery", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false,
  } });
}

export function getSupabase() {
  const { url, key } = publicConfig();
  return (client ??= createClient<Database>(url, key, {
    auth: {
      storage: sessionStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  }));
}
