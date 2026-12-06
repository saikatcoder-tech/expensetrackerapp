import { Pressable, Text } from "react-native";
import { usePalette } from "@/hooks/use-palette";
import { font, layout } from "@/theme/tokens";

export function LedgerAction({ label, onPress, selected = false, disabled = false }: {
  label: string; onPress: () => void; selected?: boolean; disabled?: boolean;
}) {
  const colors = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
      className="justify-center border px-3"
      style={({ pressed }) => ({ maxWidth: "100%", minHeight: layout.touch, borderRadius: layout.controlRadius, opacity: disabled ? 0.6 : 1,
        borderColor: selected ? colors.ink : colors.line, backgroundColor: selected ? colors.ink : pressed ? colors.tint : colors.surface })}>
      <Text style={{ fontFamily: font.strong, color: selected ? colors.surface : colors.ink }}>{label}</Text>
    </Pressable>
  );
}
