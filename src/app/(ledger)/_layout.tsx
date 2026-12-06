import { Stack } from "expo-router";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { LedgerNoticeProvider } from "@/components/ledger-notice";

export const unstable_settings = { anchor: "(tabs)" };

export default function LedgerLayout() {
  const colors = usePalette();
  const { reducedMotion } = useAppearance();
  return <LedgerNoticeProvider><Stack screenOptions={{ headerShown: false, animation: reducedMotion ? "none" : "fade", contentStyle: { backgroundColor: colors.page } }}>
    <Stack.Screen name="(tabs)" />
    <Stack.Screen name="add-transaction" options={{ presentation: "modal", animation: reducedMotion ? "none" : "slide_from_bottom" }} />
    <Stack.Screen name="new-account" options={{ presentation: "modal", animation: reducedMotion ? "none" : "slide_from_bottom" }} />
    <Stack.Screen name="menu" options={{ presentation: "modal" }} />
  </Stack></LedgerNoticeProvider>;
}
