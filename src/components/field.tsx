import { useState } from "react";
import { Text, TextInput, View, type TextInputProps } from "react-native";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { font, layout } from "@/theme/tokens";

export function Field({ label, prominent = false, ...props }: TextInputProps & { label: string; prominent?: boolean }) {
  const colors = usePalette();
  const { scheme } = useAppearance();
  const [focused, setFocused] = useState(false);
  return (
    <View className="gap-2">
      <Text style={{ fontFamily: font.strong, color: colors.ink }}>{label}</Text>
      <TextInput autoCapitalize="none" autoCorrect={false} {...props} accessibilityLabel={label}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        placeholderTextColor={colors.secondary} keyboardAppearance={scheme}
        style={{ minHeight: props.multiline ? 88 : layout.touch, borderRadius: layout.controlRadius, padding: 12, borderWidth: 1,
          textAlignVertical: props.multiline ? "top" : "center", fontFamily: prominent ? font.display : font.regular, fontSize: prominent ? 32 : 16,
          backgroundColor: colors.surface, borderColor: focused ? colors.ink : colors.line, color: colors.ink }} />
    </View>
  );
}
