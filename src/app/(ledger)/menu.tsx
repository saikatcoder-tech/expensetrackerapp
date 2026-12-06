import { router } from "expo-router";
import { Text, TouchableOpacity, View } from "react-native";
import { Screen } from "@/components/screen";
import { Icon } from "@/components/icon";
import { usePalette } from "@/hooks/use-palette";
import { font, layout } from "@/theme/tokens";

const destinations = [
  ["Reports", "/reports", "reports", "accountWash"], ["Budgets", "/budgets", "planning", "incomeWash"], ["Savings Goals", "/savings-goals", "goals", "aiWash"],
  ["Categories", "/categories", "category", "expenseWash"], ["Appearance", "/appearance", "system", "tint"], ["Settings", "/settings", "settings", "tint"],
] as const;

export default function DashboardMenu() {
  const colors = usePalette();
  return <Screen title="Menu" header="close">
    <View style={{ borderRadius: layout.cardRadius, backgroundColor: colors.surface, overflow: "hidden", borderWidth: 1, borderColor: colors.line }}>
      {destinations.map(([label, href, icon, wash], i) => <TouchableOpacity key={href} accessibilityRole="button" activeOpacity={0.72} onPress={() => router.replace(href)}
        style={{ minHeight: 60, paddingVertical: 10, paddingHorizontal: layout.gap, gap: layout.gap, flexDirection: "row", alignItems: "center", borderTopWidth: i ? 1 : 0,
          borderColor: colors.line }}>
        <View style={{ width: 36, height: 36, borderRadius: layout.controlRadius, alignItems: "center", justifyContent: "center", backgroundColor: colors[wash] }}>
          <Icon name={icon} color={colors.ink} size={19} />
        </View>
        <Text style={{ flex: 1, fontFamily: font.strong, fontSize: 16, color: colors.ink }}>{label}</Text>
        <Icon name="next" color={colors.secondary} size={16} />
      </TouchableOpacity>)}
    </View>
  </Screen>;
}
