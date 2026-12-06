import { Pressable, Text, View } from "react-native";
import { Icon } from "@/components/icon";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { font, layout } from "@/theme/tokens";

export function AppearanceControl({ open, toggle }: { open: boolean; toggle: () => void }) {
  const { mode } = useAppearance();
  const colors = usePalette();
  return <Pressable accessibilityRole="button" accessibilityLabel={`Appearance: ${mode}`} accessibilityState={{ expanded: open }}
    onPress={toggle} style={({ pressed }) => ({ width: layout.touch, minHeight: layout.touch, borderRadius: 24,
      alignItems: "center", justifyContent: "center", backgroundColor: pressed || open ? colors.tint : colors.surface,
      borderWidth: 1, borderColor: colors.line })}>
    <Icon name={mode} color={colors.ink} size={20} />
  </Pressable>;
}

export function AppearanceOptions({ close }: { close?: () => void }) {
  const { mode, change, saving } = useAppearance();
  const colors = usePalette();
  return <View accessibilityRole="radiogroup" accessibilityLabel="Appearance options" style={{ flexDirection: "row", flexWrap: "wrap", gap: 4,
    padding: 4, backgroundColor: colors.surface, borderRadius: layout.controlRadius, borderWidth: 1, borderColor: colors.line }}>
    {(["system", "light", "dark"] as const).map(value => <Pressable key={value} accessibilityRole="radio"
      accessibilityState={{ checked: mode === value, disabled: saving }} disabled={saving}
      onPress={async () => { await change(value); close?.(); }}
      style={{ flexGrow: 1, minHeight: layout.touch, paddingHorizontal: 8, flexDirection: "row", gap: 6,
        alignItems: "center", justifyContent: "center", borderRadius: 9, backgroundColor: mode === value ? colors.tint : colors.surface }}>
      <Icon name={value} size={16} color={colors.ink} />
      <Text style={{ fontFamily: font.strong, color: colors.ink }}>{value[0].toUpperCase() + value.slice(1)}</Text>
    </Pressable>)}
  </View>;
}
