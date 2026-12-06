import { useState, type PropsWithChildren } from "react";
import { Platform, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { AppearanceControl, AppearanceOptions } from "@/components/appearance-control";
import { font, layout } from "@/theme/tokens";

export function Screen({ title, subtitle, bottomInset = false, children }: PropsWithChildren<{ title: string; subtitle?: string; bottomInset?: boolean }>) {
  const colors = usePalette();
  const { error } = useAppearance();
  const [open, setOpen] = useState(false);
  const { width } = useWindowDimensions();
  return (
    <SafeAreaView edges={bottomInset ? ["top","left","right","bottom"] : ["top","left","right"]} style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: width < 360 ? 12 : layout.inset, paddingBottom: 32 }}>
        <View style={{ width: "100%", maxWidth: layout.maxWidth, alignSelf: "center", gap: layout.gap }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: layout.gap }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text accessibilityRole="header" style={{ color: colors.ink, fontFamily: font.display, fontSize: 30, letterSpacing: -1 }}>{title}</Text>
              {subtitle && <Text style={{ color: colors.secondary, fontFamily: font.regular, fontSize: 15, lineHeight: 22 }}>{subtitle}</Text>}
            </View>
            <AppearanceControl open={open} toggle={() => setOpen(v => !v)} />
          </View>
          {open && <AppearanceOptions close={() => setOpen(false)} />}
          {error ? <Text accessibilityRole="alert" style={{ color: colors.expenseText }}>{error}</Text> : null}
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
