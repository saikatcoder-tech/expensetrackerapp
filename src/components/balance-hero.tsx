import type { PropsWithChildren } from "react";
import { StyleSheet, Text, View } from "react-native";
import { GlassSurface, Glow, GradientFill, SoftShadow } from "@/components/glass";
import { Icon } from "@/components/icon";
import { usePalette } from "@/hooks/use-palette";
import { formatExactINR } from "@/lib/currency";
import { font } from "@/theme/tokens";

// The rupee symbol and whole amount lead; paise are quieter so large balances stay elegant.
export function splitAmount(value: string) {
  const index = value.lastIndexOf(".");
  return index > 0 ? [value.slice(0, index), value.slice(index)] as const : [value, ""] as const;
}

export function AmountText({ value, size = 38, fractionSize = Math.round(size * 0.55) }: { value: string; size?: number; fractionSize?: number }) {
  const c = usePalette();
  const [whole, fraction] = splitAmount(value);
  return <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} accessibilityLabel={value}
    style={{ color: c.ink, fontFamily: font.display, fontSize: size, letterSpacing: -size / 24 }}>
    {whole}<Text style={{ color: c.secondary, fontSize: fractionSize, letterSpacing: 0 }}>{fraction}</Text>
  </Text>;
}

export function BalanceHero({ label, value, children }: PropsWithChildren<{ label: string; value: string }>) {
  const c = usePalette();
  return <View style={{ borderRadius: 28 }}>
    <SoftShadow height={58} inset={28} opacity={0.26} />
    <View style={{ borderRadius: 28, overflow: "hidden", borderWidth: 1, borderColor: c.glassEdge, padding: 22, gap: 16 }}>
      <GradientFill stops={c.hero.map(color => ({ color }))} from={[0, 0]} to={[1, 1]} />
      <Glow color="#FFFFFF" opacity={c.heroGlow} style={{ right: -50, top: -70, width: 220, height: 220 }} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: c.heroVeil, pointerEvents: "none" }]} />
      <View style={[StyleSheet.absoluteFill, { borderRadius: 27, borderWidth: 1, borderColor: c.glassBorder, pointerEvents: "none" }]} />
      <View style={{ gap: 6 }}>
        <Text style={{ color: c.secondary, fontFamily: font.strong, fontSize: 13, letterSpacing: 0.1 }}>{label}</Text>
        <AmountText value={value} size={38} />
      </View>
      {children}
    </View>
  </View>;
}

function Flow({ kind, label, value, compact }: { kind: "income" | "expense"; label: string; value: string; compact: boolean }) {
  const c = usePalette();
  const income = kind === "income";
  const size = compact ? 20 : 22;
  return <View accessible accessibilityLabel={`${label}: ${value}`} style={{ flex: 1, gap: compact ? 4 : 6 }}>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center",
        backgroundColor: income ? c.incomeWash : c.expenseWash }}>
        <Icon name={income ? "inflow" : "outflow"} size={compact ? 12 : 13} color={income ? c.incomeText : c.expenseText} weight={2.2} />
      </View>
      <Text style={{ fontSize: 12.5, color: c.secondary, fontFamily: font.strong }}>{label}</Text>
    </View>
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}
      style={{ fontFamily: font.strong, fontSize: compact ? 15 : 17, letterSpacing: -0.3, color: income ? c.incomeText : c.expenseText }}>{value}</Text>
  </View>;
}

export function FlowPair({ income, expense, compact = false, divider = true }: { income: string; expense: string; compact?: boolean; divider?: boolean }) {
  const c = usePalette();
  return <View style={{ gap: compact ? 10 : 14 }}>
    {divider && <View style={{ height: StyleSheet.hairlineWidth * 2, backgroundColor: c.hairline }} />}
    <View style={{ flexDirection: "row", gap: 12 }}>
      <Flow kind="income" label="Income" value={formatExactINR(income)} compact={compact} />
      <Flow kind="expense" label="Expenses" value={formatExactINR(expense)} compact={compact} />
    </View>
  </View>;
}

// A calm standalone summary for screens where the month is already chosen elsewhere.
export function FlowCard({ income, expense }: { income: string; expense: string }) {
  return <GlassSurface radius={20} style={{ padding: 16 }}>
    <FlowPair income={income} expense={expense} divider={false} />
  </GlassSurface>;
}
