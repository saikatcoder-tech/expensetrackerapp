import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Screen } from "@/components/screen";
import { Meter, Panel } from "@/components/dashboard-panel";
import { router } from "expo-router";
import { LedgerAction } from "@/components/ledger-action";
import { useDashboard } from "@/hooks/use-dashboard";
import { usePalette } from "@/hooks/use-palette";
import { formatINR } from "@/lib/currency";
import { limitStatus } from "@/lib/planning-math";
import { accents, font, layout } from "@/theme/tokens";
import { Icon } from "@/components/icon";

const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" });
const dateLabel = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const barColors = [accents.expense, accents.ai, accents.transfer];

export default function Overview() {
  const { data, error, refresh } = useDashboard();
  const colors = usePalette();
  const muted = { color: colors.secondary, fontFamily: font.regular };
  const ink = { color: colors.ink };
  const usage = data?.budget ? data.expenses / data.budget : null;
  return (
    <Screen title="Dashboard" header="dashboard">
      {error ? (
        <Panel title="Dashboard unavailable">
          <Text accessibilityRole="alert" style={muted}>{error}</Text>
        </Panel>
      ) : !data ? (
        <ActivityIndicator size="large" accessibilityLabel="Loading your dashboard" color={colors.accent} />
      ) : (
        <>
          <View style={{ gap: layout.small, padding: layout.inset, borderRadius: layout.cardRadius, backgroundColor: colors.accountWash }}>
            <View className="flex-row items-center gap-2">
              <Icon name="wallet" color={colors.ink} size={18} /><Text style={{ ...ink, fontFamily: font.strong }}>Net balance</Text>
            </View>
            <Text accessibilityLabel={`Total balance ${formatINR(data.balance)}`} style={{ ...ink, fontFamily: font.display, fontSize: 34, letterSpacing: -1 }}>{formatINR(data.balance)}</Text>
            <Text style={muted}>Income less expenses through today</Text>
          </View>

          <Panel title={monthLabel.format(new Date(`${data.month}T12:00:00`))}>
            <View className="flex-row flex-wrap gap-3">
              {([["Income", data.income], ["Expenses", data.expenses]] as const).map(([label, value]) => (
                <View key={label} className="min-w-32 flex-1 gap-2 rounded-xl p-3" style={{ backgroundColor: label === "Income" ? colors.incomeWash : colors.expenseWash }}>
                  <View className="flex-row flex-wrap items-center gap-1"><Icon name={label === "Income" ? "income" : "expense"} color={colors.ink} size={16} /><Text style={ink}>{label}</Text></View>
                  <Text style={{ fontSize: 18, fontFamily: font.strong, color: label === "Income" ? colors.incomeText : colors.expenseText }}>{formatINR(value)}</Text>
                </View>
              ))}
            </View>
            <View className="flex-row flex-wrap items-center justify-between gap-2 rounded-xl p-3" style={{ backgroundColor: colors.aiWash }}>
              <Text style={{ color: colors.aiText }}>Saved across all goals</Text>
              <Text style={{ ...ink, fontFamily: font.strong, fontSize: 18 }}>{formatINR(data.saved)}</Text>
            </View>
          </Panel>

          <Panel title="Monthly budget">
            {usage !== null && data.budget !== null ? (
              <>
                <Text className="text-base font-semibold" style={ink}>{Math.floor(usage * 100)}% used</Text>
                {usage >= 0.8 && <Text accessibilityLiveRegion="polite" style={ink}>{limitStatus(data.expenses, data.budget)}</Text>}
                <Meter fraction={usage} color={usage >= 0.8 ? accents.expense : colors.accent} />
                <Text style={muted}>{formatINR(data.expenses)} of {formatINR(data.budget)}{usage > 1 ? `  ·  ${formatINR(data.expenses - data.budget)} over budget` : ""}</Text>
              </>
            ) : <Text style={muted}>No budget set for this month.</Text>}
          </Panel>

          <Panel title="Spending by category">
            <Text style={muted}>Share of this month&apos;s expenses</Text>
            {data.spending.length ? data.spending.map(([name, amount], i) => (
              <View key={name} className="gap-2">
                <View className="flex-row flex-wrap justify-between gap-2">
                  <View className="flex-row items-center gap-2" style={{ maxWidth: "100%" }}>
                    <View className="rounded-lg p-1" style={{ backgroundColor: [colors.expenseWash, colors.aiWash, colors.accountWash][i % 3] }}><Icon name="category" size={16} color={colors.ink} /></View>
                    <Text style={{ ...ink, flexShrink: 1, fontFamily: font.strong }}>{name}</Text>
                  </View>
                  <Text style={muted}>{formatINR(amount)} · {Math.round(amount / data.expenses * 100)}%</Text>
                </View>
                <Meter fraction={amount / data.expenses} color={barColors[i % barColors.length]} />
              </View>
            )) : <Text style={ink}>No spending recorded this month.</Text>}
          </Panel>

          <Panel title="Recent transactions">
            {data.recent.length ? data.recent.map(row => (
              <View key={row.id} className="flex-row flex-wrap items-center justify-between gap-3 border-t pt-3" style={{ borderColor: colors.line }}>
                <View className="min-w-32 flex-1 gap-1">
                  <Text numberOfLines={2} className="font-semibold" style={ink}>{row.note?.trim() || row.category.name}</Text>
                  <Text className="text-xs" style={muted}>{row.note?.trim() ? `${row.category.name} · ` : ""}{dateLabel.format(new Date(`${row.occurred_on}T12:00:00`))}</Text>
                </View>
                <Text className="font-bold" style={{ color: row.kind === "income" ? colors.incomeText : colors.expenseText }}>
                  {row.kind === "income" ? "+" : "-"}{formatINR(row.amount_paise)}
                </Text>
              </View>
            )) : <Text style={muted}>Your latest transactions will appear here.</Text>}
            <LedgerAction label="View transactions" onPress={() => router.navigate("/accounts")} />
          </Panel>
        </>
      )}
      {(data || error) ? <Pressable accessibilityRole="button" onPress={refresh} className="min-h-12 items-center justify-center">
        <Text className="font-semibold" style={{ color: colors.accent }}>{error ? "Try again" : "Refresh dashboard"}</Text>
      </Pressable> : null}
    </Screen>
  );
}
