import { useState } from "react";
import { Text, View } from "react-native";
import { Screen } from "@/components/screen";
import { Panel } from "@/components/dashboard-panel";
import { Field } from "@/components/field";
import { LedgerAction } from "@/components/ledger-action";
import { AuthButton } from "@/components/auth-button";
import { TransactionEditor } from "@/components/transaction-editor";
import { usePalette } from "@/hooks/use-palette";
import { askAssistant, type Answer, type AssistantDraft, type Mode } from "@/lib/assistant";
import { localDay } from "@/lib/dashboard";
import { validDate } from "@/lib/ledger-input";
import { getOwner, pages, type Category } from "@/lib/transactions";
import { getSupabase } from "@/lib/supabase";

const choices: [Mode, string, string][] = [
  ["chat", "Chat", "What would you like to know about your spending?"],
  ["analysis", "Analyze expenses", "Analyze my monthly expenses"],
  ["savings", "Saving ideas", "How can I reduce spending?"],
  ["summary", "Month in review", "Summarize my month"],
  ["draft", "Draft an entry", "e.g. Spent INR 240 on lunch yesterday"],
];
type Turn = { question: string; month: string; answer: Answer };
type Review = { owner: string; categories: Category[]; draft: AssistantDraft };

export default function Assistant() {
  const colors = usePalette();
  const [mode, setMode] = useState<Mode>("chat");
  const [month, setMonth] = useState(localDay(new Date()).slice(0,7));
  const [message, setMessage] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [review, setReview] = useState<Review>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const latest = turns.at(-1);
  async function run(action: "ask" | "review") {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      if (action === "review" && latest?.answer.draft) {
        const owner = await getOwner();
        const categories = await pages<Category>((a,b) => getSupabase().from("categories").select("id,name")
          .eq("user_id", owner).order("id").range(a,b));
        setReview({ owner, categories, draft: latest.answer.draft });
      } else {
        if (!validDate(`${month}-01`)) throw new Error("Enter a month in YYYY-MM format.");
        const question = message.trim();
        if (!question) throw new Error("Enter a question or choose a suggested task.");
        const answer = await askAssistant(mode, question, `${month}-01`, latest?.month === month ? latest.question : undefined);
        setTurns(prev => [...prev.slice(-9), { question, answer, month }]);
        setMessage("");
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Assistant unavailable."); }
    finally { setBusy(false); }
  }
  return <Screen title="Money coach" header="back">
    {review ? <TransactionEditor owner={review.owner} categories={review.categories} draft={review.draft}
      onCategory={item => setReview({ ...review, categories: [...review.categories, item] })}
      onCancel={() => setReview(undefined)} onSaved={() => {
        setReview(undefined); setNotice("Transaction saved to your ledger.");
        setTurns(prev => prev.map((turn,i) => i === prev.length - 1 ? { ...turn, answer: { text: "Draft saved." } } : turn));
      }} /> : <>
      <Panel title="Private spending insights" badge="assistant">
        <Text style={{ color: colors.muted }}>Your ledger stays in Supabase. Gemini receives budgeting topics and broad cash-flow signals, not your raw message or amounts. Suggestions are not financial advice.</Text>
        <View className="flex-row flex-wrap gap-2">{choices.map(([value,label,prompt]) => <LedgerAction key={value} label={label}
          disabled={busy} selected={mode === value} onPress={() => { setMode(value); setMessage(value === "chat" || value === "draft" ? "" : prompt); }} />)}</View>
        <Field label="Analysis month (YYYY-MM)" maxLength={7} editable={!busy} value={month} onChangeText={setMonth} />
        <Field label={mode === "draft" ? "Describe one transaction" : "Your message"} maxLength={500} editable={!busy} multiline
          value={message} onChangeText={setMessage} placeholder={choices.find(([v]) => v === mode)?.[2]} />
        <AuthButton label={mode === "draft" ? "Generate editable draft" : "Ask assistant"} busy={busy} onPress={() => run("ask")} />
      </Panel>
      {error || notice ? <Text accessibilityRole="alert" style={{ color: colors.ink }}>{error || notice}</Text> : null}
      {[...turns].reverse().map((turn,i) => <Panel key={`${turn.month}-${i}`} title={turn.question}>
        <Text selectable style={{ color: colors.ink }}>{turn.answer.text}</Text>
        {i === 0 && turn.answer.draft && <LedgerAction label="Review draft (not saved)" disabled={busy} onPress={() => run("review")} />}
      </Panel>)}
    </>}
  </Screen>;
}
