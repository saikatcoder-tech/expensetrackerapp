import { useState, type PropsWithChildren, type ReactElement } from "react";
import { Platform, Pressable, ScrollView, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { AppearanceControl, AppearanceOptions } from "@/components/appearance-control";
import { font, layout } from "@/theme/tokens";
import { router } from "expo-router";
import { Icon } from "@/components/icon";
import { LedgerNotice } from "@/components/ledger-notice";

export function returnToLedger() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

type Header = "auth" | "dashboard" | "accounts" | "back" | "close" | "detail";
export function Screen({ title, subtitle, header = "auth", bottomInset = header !== "accounts" && header !== "dashboard", renderList, closeDisabled, onBack = returnToLedger, children }: PropsWithChildren<{
  title: string; subtitle?: string; header?: Header; bottomInset?: boolean;
  renderList?: (heading: ReactElement, inset: number) => ReactElement;
  closeDisabled?: boolean;
  onBack?: () => void;
}>) {
  const colors = usePalette();
  const { error } = useAppearance();
  const [open, setOpen] = useState(false);
  const { width } = useWindowDimensions();
  const inset = width < 360 ? 12 : layout.inset;
  const content = <View style={{ width: "100%", maxWidth: layout.maxWidth, alignSelf: "center", gap: layout.gap }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: layout.gap }}>
            {(header === "back" || header === "close") && <Pressable accessibilityRole="button" accessibilityLabel={header === "back" ? "Back" : "Close"}
              disabled={closeDisabled} onPress={onBack} className="h-12 w-12 items-center justify-center"><Icon name={header} color={colors.ink} /></Pressable>}
            <View style={{ flex: 1, gap: 4 }}>
              <Text accessibilityRole="header" style={{ color: colors.ink, fontFamily: font.display, fontSize: 30, letterSpacing: -1 }}>{title}</Text>
              {subtitle && <Text style={{ color: colors.secondary, fontFamily: font.regular, fontSize: 15, lineHeight: 22 }}>{subtitle}</Text>}
            </View>
            {header === "auth" && <AppearanceControl open={open} toggle={() => setOpen(v => !v)} />}
            {header === "dashboard" && <Pressable accessibilityRole="button" accessibilityLabel="Open dashboard menu" onPress={() => router.navigate("/menu")}
              className="h-12 w-12 items-center justify-center rounded-full border" style={{ borderColor: colors.line, backgroundColor: colors.surface }}>
              <Icon name="menu" color={colors.ink} /></Pressable>}
          </View>
          {open && <AppearanceOptions close={() => setOpen(false)} />}
          {error ? <Text accessibilityRole="alert" style={{ color: colors.expenseText }}>{error}</Text> : null}
          {(header==="dashboard" || header==="accounts") && <LedgerNotice/>}
          {children}
        </View>;
  return (
    <SafeAreaView edges={bottomInset ? ["top","left","right","bottom"] : ["top","left","right"]} style={{ flex: 1, backgroundColor: colors.page }}>
      {renderList ? renderList(content,inset) : <ScrollView automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: inset, paddingBottom: 32 }}>{content}</ScrollView>}
      {(header === "dashboard" || header === "accounts") && <View style={{ alignItems: "flex-end", paddingRight: layout.inset, paddingVertical: 4 }}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open AI assistant" activeOpacity={0.75} onPress={() => router.navigate("/assistant")}
          style={{ width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center",
            backgroundColor: colors.aiWash, borderWidth: 1, borderColor: colors.line }}>
          <Icon name="assistant" color={colors.aiText} /></TouchableOpacity>
      </View>}
    </SafeAreaView>
  );
}
