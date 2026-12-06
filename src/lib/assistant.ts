import { FunctionsHttpError } from "@supabase/supabase-js";
import type { Mode } from "../../supabase/functions/financial-assistant/logic";
import { localDay } from "@/lib/dashboard";
import { getSupabase } from "@/lib/supabase";

export type AssistantDraft = { kind: "expense" | "income"; amount: string; day: string; note: string; categoryId: string; suggestedName: string };
export type Answer = { text: string; draft?: AssistantDraft };
export type { Mode };

export async function askAssistant(mode: Mode, message: string, month: string, previous?: string) {
  const { data, error } = await getSupabase().functions.invoke<Answer>("financial-assistant", {
    body: { mode, message, today: localDay(new Date()), month, previous },
  });
  if (error instanceof FunctionsHttpError) {
    const detail = await error.context.json().catch(() => null);
    throw new Error(typeof detail?.error === "string" ? detail.error : `Assistant request failed (${error.context.status}).`);
  }
  if (error) throw error;
  if (!data || typeof data.text !== "string") throw new Error("Invalid assistant response. Try again.");
  return data;
}
