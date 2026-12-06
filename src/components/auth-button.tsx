import { ActivityIndicator, TouchableOpacity, Text } from "react-native";
import { usePalette } from "@/hooks/use-palette";
import { font, layout } from "@/theme/tokens";

export function AuthButton({ label, busy, onPress }: { label: string; busy: boolean; onPress: () => void }) {
  const colors = usePalette();
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy, disabled: busy }}
      disabled={busy} activeOpacity={0.75} onPress={onPress}
      style={{ alignItems: "center", justifyContent: "center", paddingHorizontal: layout.gap, minHeight: layout.touch,
        borderRadius: layout.controlRadius, backgroundColor: colors.ink, opacity: busy ? 0.75 : 1 }}>
      {busy ? <ActivityIndicator color={colors.page} /> :
        <Text style={{ fontSize: 16, fontFamily: font.strong, color: colors.page }}>{label}</Text>}
    </TouchableOpacity>
  );
}
