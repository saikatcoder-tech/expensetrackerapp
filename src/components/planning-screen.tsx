import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { Meter, Panel } from "@/components/dashboard-panel";
import { LedgerAction } from "@/components/ledger-action";
import { PlanEditor, type EditPlan } from "@/components/plan-editor";
import { PlanningComparison } from "@/components/planning-comparison";
import { usePalette } from "@/hooks/use-palette";
import { formatINR } from "@/lib/currency";
import { localDay } from "@/lib/dashboard";
import { loadPlanning, type Plan } from "@/lib/planning";
import { limitStatus, shiftMonth } from "@/lib/planning-math";
import { accents } from "@/theme/tokens";

function LimitRow({ label, spent, amount, edit }: { label: string; spent: number; amount?: number; edit: () => void }) {
  const colors = usePalette();
  const status = amount === undefined ? null : limitStatus(spent, amount);
  return <View className="gap-2 rounded-2xl p-4" style={{ backgroundColor: colors.page }}>
    <Text className="font-bold" style={{ color: colors.ink }}>{label}</Text>
    <Text style={{ color: colors.muted }}>{formatINR(spent)} spent{amount === undefined ? " · No limit set" : ` of ${formatINR(amount)}`}</Text>
    {amount !== undefined && <>
      <Meter fraction={spent / amount} color={status === "On track" ? accents.income : accents.expense} />
      <Text accessibilityLiveRegion="polite" style={{ color: colors.ink }}>{status} · {formatINR(Math.abs(amount - spent))} {spent > amount ? "over budget" : "remaining"}</Text>
    </>}
    <LedgerAction label={amount === undefined ? `Set ${label} limit` : `Edit ${label} limit`} onPress={edit} />
  </View>;
}

type Section = "Reports" | "Budgets" | "Savings Goals";
function MonthPlan({ month, change, section }: { month: string; change: (month: string) => void; section: Section }) {
  const colors = usePalette();
  const [plan, setPlan] = useState<Plan>();
  const [error, setError] = useState("");
  const [edit, setEdit] = useState<EditPlan>();
  const active = useRef<AbortController | null>(null);
  const refresh = useCallback(() => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setPlan(undefined);
    setError("");
    loadPlanning(month, controller.signal).then(data => {
      if (!controller.signal.aborted) setPlan(data);
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load planning data.");
    });
  }, [month]);
  useFocusEffect(useCallback(() => {
    refresh();
    return () => active.current?.abort();
  }, [refresh]));

  return <Screen title={section} header="back" subtitle={section === "Savings Goals" ? undefined : new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(`${month}T12:00:00`))}>
    {!edit && section !== "Savings Goals" && <View className="flex-row flex-wrap justify-between gap-2">
      <LedgerAction label="Previous month" onPress={() => change(shiftMonth(month, -1))} />
      <LedgerAction label="Next month" onPress={() => change(shiftMonth(month, 1))} />
    </View>}
    {error ? <Panel title="Planning unavailable">
      <Text accessibilityRole="alert" style={{ color: colors.ink }}>{error}</Text>
      <LedgerAction label="Try again" onPress={refresh} />
    </Panel> : !plan ? <ActivityIndicator accessibilityLabel="Loading plan" color={colors.accent} /> :
      edit ? <PlanEditor edit={edit} plan={plan} onCancel={() => setEdit(undefined)} onSaved={() => { setEdit(undefined); refresh(); }} /> : <>
        {section === "Budgets" && <Panel title="Monthly limits">
          <Text style={{ color: colors.muted }}>Get an in-app warning at 80% of each limit. Category limits are independent of the overall budget.</Text>
          <LimitRow label="Overall" spent={plan.total} amount={plan.budget ?? undefined}
            edit={() => setEdit({ kind: "limit", category: "", amount: plan.budget ?? undefined })} />
          {plan.categories.map(category => {
            const amount = plan.limits.find(limit => limit.category_id === category.id)?.limit_paise;
            return <LimitRow key={category.id} label={category.name} spent={plan.current.get(category.id) ?? 0} amount={amount}
              edit={() => setEdit({ kind: "limit", category: category.id, amount })} />;
          })}
          {!plan.categories.length && <Text style={{ color: colors.muted }}>Add a category from the dashboard menu to set its spending limit.</Text>}
        </Panel>}
        {section === "Reports" && <PlanningComparison plan={plan} />}
        {section === "Savings Goals" && <Panel title="Goal progress" badge="goals">
          <Text style={{ color: colors.muted }}>Goals carry across months. Update the total saved as you make progress.</Text>
          <LedgerAction label="New savings goal" onPress={() => setEdit({ kind: "goal" })} />
          {plan.goals.map(goal => <View key={goal.id} className="gap-2 rounded-2xl p-4" style={{ backgroundColor: colors.page }}>
            <Text className="font-bold" style={{ color: colors.ink }}>{goal.name}</Text>
            <Text style={{ color: colors.muted }}>{formatINR(goal.saved_paise)} of {formatINR(goal.target_paise)}{goal.target_date ? ` · By ${goal.target_date}` : ""}</Text>
            <Meter fraction={goal.saved_paise / goal.target_paise} color={accents.ai} />
            <Text style={{ color: colors.ink }}>{goal.saved_paise >= goal.target_paise ? "Goal reached" : `${Math.floor(goal.saved_paise / goal.target_paise * 100)}% saved`}</Text>
            <LedgerAction label="Update goal" onPress={() => setEdit({ kind: "goal", goal })} />
          </View>)}
        </Panel>}
      </>}
  </Screen>;
}

export function PlanningScreen({ section }: { section: Section }) {
  const [month, setMonth] = useState(() => `${localDay(new Date()).slice(0, 7)}-01`);
  return <MonthPlan key={month} month={month} change={setMonth} section={section} />;
}
