import { useState, type PropsWithChildren, type ReactElement } from "react";
import { Platform, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { AppearanceControl, AppearanceOptions } from "@/components/appearance-control";
import { font, layout } from "@/theme/tokens";
import { router } from "expo-router";
import { Backdrop } from "@/components/glass";
import { IconButton } from "@/components/icon-button";
import { useNavLayout } from "@/components/floating-nav";
import { LedgerNotice } from "@/components/ledger-notice";

export function returnToLedger() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

type Header = "auth" | "dashboard" | "accounts" | "back" | "close" | "detail";
export function Screen({ title, subtitle, header = "auth", bottomInset = header !== "accounts" && header !== "dashboard", renderList, closeDisabled, onBack = returnToLedger, children }: PropsWithChildren<{
  title: string; subtitle?: string; header?: Header; bottomInset?: boolean;
  renderList?: (heading: ReactElement, inset: number, clearance: number) => ReactElement;
  closeDisabled?: boolean;
  onBack?: () => void;
}>) {
  const colors = usePalette();
  const { error } = useAppearance();
  const [open, setOpen] = useState(false);
  const { width } = useWindowDimensions();
  const { clearance: navClearance } = useNavLayout();
  const inset = width < 360 ? 14 : layout.inset;
  // The floating navigation and assistant button overlay the tab screens, so their lists end above them.
  const clearance = header === "dashboard" || header === "accounts" ? navClearance : 32;
  const primary = header === "dashboard" || header === "accounts";
  const content = <View style={{ width: "100%", maxWidth: layout.maxWidth, alignSelf: "center", gap: layout.gap }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 }}>
            {(header === "back" || header === "close") && <IconButton icon={header} label={header === "back" ? "Back" : "Close"}
              disabled={closeDisabled} onPress={onBack} />}
            <View style={{ flex: 1, gap: 4 }}>
              <Text accessibilityRole="header" style={{ color: colors.ink, fontFamily: font.display, fontSize: primary ? 30 : 24, letterSpacing: primary ? -1 : -0.7 }}>{title}</Text>
              {subtitle ? <Text style={{ color: colors.secondary, fontFamily: font.regular, fontSize: 15, lineHeight: 22 }}>{subtitle}</Text> : null}
            </View>
            {header === "auth" && <AppearanceControl open={open} toggle={() => setOpen(v => !v)} />}
            {header === "dashboard" && <IconButton icon="menu" label="Open dashboard menu" onPress={() => router.navigate("/menu")} />}
          </View>
          {open && <AppearanceOptions close={() => setOpen(false)} />}
          {error ? <Text accessibilityRole="alert" style={{ color: colors.expenseText }}>{error}</Text> : null}
          {(header==="dashboard" || header==="accounts") && <LedgerNotice/>}
          {children}
        </View>;
  return (
    <SafeAreaView edges={bottomInset ? ["top","left","right","bottom"] : ["top","left","right"]} style={{ flex: 1, backgroundColor: colors.page }}>
      <Backdrop />
      {renderList ? renderList(content,inset,clearance) : <ScrollView automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: inset, paddingBottom: clearance }}>{content}</ScrollView>}
    </SafeAreaView>
  );
}
