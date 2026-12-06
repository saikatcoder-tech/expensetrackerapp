import { useState } from "react";
import { Text, TextInput, View, type TextInputProps } from "react-native";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { font } from "@/theme/tokens";

// `compact` swaps the visible label for a placeholder; the label stays as the accessible name.
export function Field({ label, prominent = false, compact = false, ...props }: TextInputProps & { label: string; prominent?: boolean; compact?: boolean }) {
  const colors = usePalette();
  const { scheme } = useAppearance();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {!compact && <Text style={{ fontFamily: font.strong, color: colors.secondary, fontSize: 13 }}>{label}</Text>}
      <TextInput autoCapitalize="none" autoCorrect={false} {...props} accessibilityLabel={label}
        placeholder={props.placeholder ?? (compact ? label : undefined)}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        placeholderTextColor={colors.muted} keyboardAppearance={scheme} selectionColor={colors.brand}
        style={{ minHeight: props.multiline ? 92 : 50, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1.5,
          textAlignVertical: props.multiline ? "top" : "center", fontFamily: prominent ? font.display : font.regular, fontSize: prominent ? 32 : 16,
          backgroundColor: colors.field, borderColor: focused ? colors.brand : "transparent", color: colors.ink, outlineWidth: 0 }} />
    </View>
  );
}
