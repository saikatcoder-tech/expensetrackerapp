import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Meter, Panel } from "@/components/dashboard-panel";
import { LedgerAction } from "@/components/ledger-action";
import { usePalette } from "@/hooks/use-palette";
import { formatINR } from "@/lib/currency";
import type { Plan } from "@/lib/planning";
import { shiftMonth } from "@/lib/planning-math";
import { accents } from "@/theme/tokens";

export function PlanningComparison({ plan }: { plan: Plan }) {
  const colors = usePalette();
  const [category, setCategory] = useState("");
  const [previous, setPrevious] = useState(false);
  const current = category ? plan.current.get(category) ?? 0 : plan.total;
  const prior = category ? plan.previous.get(category) ?? 0 : plan.prior;
  const scale = Math.max(current, prior, 1);
  return (
    <Panel title="Spending comparison">
      <Text style={{ color: colors.muted }}>Recorded expenses through today versus the previous calendar month. Tap a bar for its total.</Text>
      <View className="flex-row flex-wrap gap-2">
        <LedgerAction label="All spending" selected={!category} onPress={() => setCategory("")} />
        {plan.categories.map(item => <LedgerAction key={item.id} label={item.name} selected={category === item.id} onPress={() => setCategory(item.id)} />)}
      </View>
      {[false, true].map(priorBar => {
        const value = priorBar ? prior : current;
        const label = (priorBar ? shiftMonth(plan.month, -1) : plan.month).slice(0, 7);
        return <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${label}: ${formatINR(value)}`}
          accessibilityState={{ selected: previous === priorBar }} onPress={() => setPrevious(priorBar)} className="min-h-12 gap-2">
          <Text style={{ color: colors.ink }}>{label}</Text>
          <Meter fraction={value / scale} color={priorBar ? colors.muted : accents.expense} />
        </Pressable>;
      })}
      <Text className="text-xl font-bold" style={{ color: colors.ink }}>{previous ? "Previous month" : "Selected month"} · {formatINR(previous ? prior : current)}</Text>
      <Text style={{ color: colors.muted }}>{current === prior ? "No change from the previous month." : `${formatINR(Math.abs(current - prior))} ${current > prior ? "more" : "less"} than the previous month.`}</Text>
    </Panel>
  );
}
