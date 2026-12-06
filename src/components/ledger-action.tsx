import { Text } from "react-native";
import { Icon, type IconName } from "@/components/icon";
import { PressableScale } from "@/components/pressable-scale";
import { usePalette } from "@/hooks/use-palette";
import { font } from "@/theme/tokens";

export function LedgerAction({ label, onPress, selected = false, disabled = false, icon, tone }: {
  label: string; onPress: () => void; selected?: boolean; disabled?: boolean; icon?: IconName; tone?: "danger";
}) {
  const colors = usePalette();
  const color = selected ? colors.brandText : tone === "danger" ? colors.expenseText : colors.ink;
  return (
    <PressableScale accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} scaleTo={0.97}
      style={{ maxWidth: "100%", opacity: disabled ? 0.55 : 1 }}
      innerStyle={{ minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingHorizontal: 14, borderRadius: 14,
        borderWidth: 1, borderColor: selected ? colors.brand : colors.glassEdge, backgroundColor: selected ? colors.brandSoft : colors.glass }}>
      {icon && <Icon name={icon} color={color} size={17} />}
      <Text style={{ fontFamily: font.strong, fontSize: 14.5, color, flexShrink: 1 }}>{label}</Text>
    </PressableScale>
  );
}
