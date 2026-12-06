import type { PropsWithChildren } from "react";
import { Text, View } from "react-native";
import { usePalette } from "@/hooks/use-palette";
import { font, layout } from "@/theme/tokens";
import { Icon } from "@/components/icon";

export function Panel({ title, badge, children }: PropsWithChildren<{ title: string; badge?: "goals" | "assistant" }>) {
  const colors = usePalette();
  return (
    <View style={{ gap: layout.gap, padding: layout.gap, borderRadius: layout.cardRadius, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
      <View className="flex-row items-center gap-3">
        {badge && <View className="rounded-xl p-2" style={{ backgroundColor: colors.aiWash }}><Icon name={badge} color={colors.aiText} size={18} /></View>}
        <Text accessibilityRole="header" style={{ flex: 1, color: colors.ink, fontFamily: font.strong, fontSize: 18, letterSpacing: -0.4 }}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

export function Meter({ fraction, color }: { fraction: number; color: string }) {
  const colors = usePalette();
  return (
    <View className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: colors.line }}>
      <View className="h-full rounded-full" style={{ backgroundColor: color, width: `${Math.min(1, fraction) * 100}%` }} />
    </View>
  );
}
