import { useState } from "react";
import { Text, View } from "react-native";
import { AuthButton } from "@/components/auth-button";
import { Field } from "@/components/field";
import { LedgerAction } from "@/components/ledger-action";
import { Panel } from "@/components/dashboard-panel";
import { usePalette } from "@/hooks/use-palette";
import { localDay } from "@/lib/dashboard";
import { parseAmount, validDate, type LedgerEntry } from "@/lib/ledger-input";
import { addCategory, saveEntry, type Category } from "@/lib/transactions";
import { askAssistant, type AssistantDraft } from "@/lib/assistant";

export function TransactionEditor({ owner, categories, entry, draft, onCategory, onSaved, onCancel }: {
  owner: string; categories: Category[]; entry?: LedgerEntry; draft?: AssistantDraft; onCategory: (category: Category) => void;
  onSaved: () => void; onCancel: () => void;
}) {
  const colors = usePalette();
  const digits = String(entry?.amount_paise ?? 0).padStart(3, "0");
  const [amount, setAmount] = useState(entry ? `${digits.slice(0, -2)}.${digits.slice(-2)}` : draft?.amount ?? "");
  const [kind, setKind] = useState<LedgerEntry["kind"]>(entry?.kind ?? draft?.kind ?? "expense");
  const [description, setDescription] = useState(entry?.note ?? draft?.note ?? "");
  const [category, setCategory] = useState(entry?.category_id ?? draft?.categoryId ?? "");
  const [newName, setNewName] = useState(draft?.suggestedName ?? "");
  const [day, setDay] = useState(entry?.occurred_on ?? draft?.day ?? localDay(new Date()));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(action: "category" | "save" | "suggest") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (action === "suggest") {
        if (!description.trim()) throw new Error("Enter a description first.");
        const response = await askAssistant("categorize", description.trim(), `${localDay(new Date()).slice(0,7)}-01`);
        if (!response.draft) throw new Error("No category suggestion returned.");
        setCategory(response.draft.categoryId);
        setNewName(response.draft.suggestedName);
      } else if (action === "category") {
        const name = newName.trim();
        if (!name) throw new Error("Enter a category name first.");
        const existing = categories.find(item => item.name.toLowerCase() === name.toLowerCase());
        const item = existing ?? await addCategory(owner, name);
        if (!existing) onCategory(item);
        setCategory(item.id);
        setNewName("");
      } else {
        const amount_paise = parseAmount(amount);
        if (!category || newName.trim()) throw new Error("Select a category, or add the new category before saving.");
        if (!validDate(day)) throw new Error("Enter a valid date in YYYY-MM-DD format.");
        await saveEntry(owner, { amount_paise, kind, note: description.trim() || null, category_id: category, occurred_on: day }, entry?.id);
        onSaved();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel title={draft ? "Review assistant draft" : entry ? "Edit transaction" : "New transaction"}>
      <View className="flex-row gap-2">
        {(["expense", "income"] as const).map(value => <LedgerAction key={value} label={value === "income" ? "Income" : "Expense"}
          disabled={busy} selected={kind === value} onPress={() => setKind(value)} />)}
      </View>
      <Field label="Amount (INR)" keyboardType="decimal-pad" placeholder="0.00" editable={!busy} value={amount} onChangeText={setAmount} />
      <Field label="Description (optional)" maxLength={500} editable={!busy} value={description} onChangeText={setDescription} />
      {kind === "expense" && <LedgerAction label="Suggest category with AI" disabled={busy} onPress={() => submit("suggest")} />}
      <Field label="Date (YYYY-MM-DD)" maxLength={10} editable={!busy} value={day} onChangeText={setDay} />
      <Text className="font-semibold" style={{ color: colors.ink }}>Category</Text>
      <View className="flex-row flex-wrap gap-2">{categories.map(item => (
        <LedgerAction key={item.id} label={item.name} selected={item.id === category} disabled={busy}
          onPress={() => { setCategory(item.id); setNewName(""); }} />
      ))}</View>
      <Field label="New category name" placeholder="e.g. Groceries" maxLength={60} editable={!busy} value={newName} onChangeText={setNewName} />
      <LedgerAction label="Add category" disabled={busy} onPress={() => submit("category")} />
      {error ? <Text accessibilityRole="alert" style={{ color: colors.ink }}>{error}</Text> : null}
      <AuthButton label={draft ? "Confirm and save transaction" : "Save transaction"} busy={busy} onPress={() => submit("save")} />
      <LedgerAction label="Cancel" disabled={busy} onPress={onCancel} />
    </Panel>
  );
}
