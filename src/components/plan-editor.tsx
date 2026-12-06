import { useState } from "react";
import { Text, View } from "react-native";
import { Field } from "@/components/field";
import { AuthButton } from "@/components/auth-button";
import { LedgerAction } from "@/components/ledger-action";
import { Panel } from "@/components/dashboard-panel";
import { parseAmount, validDate } from "@/lib/ledger-input";
import { writeLimit, writeGoal, type Goal, type Plan } from "@/lib/planning";
import { rupeeInput } from "@/lib/planning-math";
import { usePalette } from "@/hooks/use-palette";

export type EditPlan = { kind: "limit"; category: string; amount?: number } | { kind: "goal"; goal?: Goal };

export function PlanEditor({ edit, plan, onSaved, onCancel }: {
  edit: EditPlan; plan: Plan; onSaved: () => void; onCancel: () => void;
}) {
  const colors = usePalette();
  const goal = edit.kind === "goal" ? edit.goal : undefined;
  const initial = edit.kind === "limit" ? edit.amount : goal?.target_paise;
  const [amount, setAmount] = useState(initial === undefined ? "" : rupeeInput(initial));
  const [name, setName] = useState(goal?.name ?? "");
  const [saved, setSaved] = useState(rupeeInput(goal?.saved_paise ?? 0));
  const [date, setDate] = useState(goal?.target_date ?? "");
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const title = edit.kind === "goal" ? "Savings goal" : edit.category ? plan.categories.find(c => c.id === edit.category)?.name + " limit" : "Overall budget";

  async function submit(remove: boolean) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (edit.kind === "limit") await writeLimit(plan, edit.category, remove ? null : parseAmount(amount));
      else if (remove) await writeGoal(plan.owner, null, goal?.id);
      else {
        if (!name.trim()) throw new Error("Give this goal a name.");
        if (date && !validDate(date)) throw new Error("Enter a valid target date in YYYY-MM-DD format.");
        await writeGoal(plan.owner, {
          name: name.trim(), target_paise: parseAmount(amount),
          saved_paise: /^0+(?:\.0{1,2})?$/.test(saved.trim()) ? 0 : parseAmount(saved),
          target_date: date || null,
        }, goal?.id);
      }
      onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your plan.");
    } finally {
      setBusy(false);
    }
  }
  return <Panel title={title}>
    {confirm ? <Text style={{ color: colors.ink }}>Remove this {edit.kind === "goal" ? "goal and its saved progress" : "spending limit"}? This cannot be undone.</Text> : <>
      {edit.kind === "goal" && <Field label="Goal name" maxLength={100} value={name} editable={!busy} onChangeText={setName} />}
      <Field label={edit.kind === "goal" ? "Target (INR)" : "Monthly limit (INR)"} keyboardType="decimal-pad" value={amount} editable={!busy} onChangeText={setAmount} />
      {edit.kind === "goal" && <>
        <Field label="Total saved so far (INR)" keyboardType="decimal-pad" value={saved} editable={!busy} onChangeText={setSaved} />
        <Field label="Target date (optional)" placeholder="YYYY-MM-DD" value={date} editable={!busy} onChangeText={setDate} />
      </>}
    </>}
    {error ? <Text accessibilityRole="alert" style={{ color: colors.ink }}>{error}</Text> : null}
    <AuthButton label={confirm ? "Confirm removal" : "Save"} busy={busy} onPress={() => submit(confirm)} />
    <View className="flex-row flex-wrap gap-2">
      <LedgerAction label="Cancel" disabled={busy} onPress={onCancel} />
      {!confirm && initial !== undefined && <LedgerAction label="Remove" disabled={busy} onPress={() => setConfirm(true)} />}
    </View>
  </Panel>;
}
