import { ActivityIndicator, Pressable, Text } from "react-native";
import { usePalette } from "@/hooks/use-palette";
import { font, layout } from "@/theme/tokens";

export function AuthButton({ label, busy, onPress }: { label: string; busy: boolean; onPress: () => void }) {
  const colors = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy, disabled: busy }}
      disabled={busy} onPress={onPress} className="items-center justify-center px-4"
      style={({ pressed }) => ({ minHeight: layout.touch, borderRadius: layout.controlRadius, backgroundColor: colors.ink, opacity: busy || pressed ? 0.75 : 1 })}>
      {busy ? <ActivityIndicator color={colors.page} /> :
        <Text style={{ fontSize: 16, fontFamily: font.strong, color: colors.page }}>{label}</Text>}
    </Pressable>
  );
}
