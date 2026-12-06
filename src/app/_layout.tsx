import "../../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { Screen } from "@/components/screen";
import { NoteCard } from "@/components/note-card";
import { LedgerAction } from "@/components/ledger-action";
import { ThemeProvider, useAppearance, usePalette } from "@/hooks/use-palette";
import { useSupabaseSession } from "@/hooks/use-supabase-session";

export default function RootLayout() {
  return <ThemeProvider><AppNavigation /></ThemeProvider>;
}

function AppNavigation() {
  const { session, error, retry } = useSupabaseSession();
  const { ready, scheme, reducedMotion } = useAppearance();
  const colors = usePalette();
  const statusBar = <StatusBar style={scheme === "dark" ? "light" : "dark"} />;
  if (error && ready) return (
    <Screen bottomInset title="Sign-in unavailable">
      {statusBar}
      <NoteCard title="Cannot initialize sign-in" detail={error} />
      <LedgerAction label="Try again" onPress={retry} />
    </Screen>
  );
  if (!ready || session === undefined) return (
    <View className="flex-1 items-center justify-center" style={{ backgroundColor: colors.page }}>
      {statusBar}
      <ActivityIndicator accessibilityLabel="Opening Pocket Ledger" size="large" color={colors.ink} />
    </View>
  );
  return (
    <>
      {statusBar}
      <Stack key={session?.user.id ?? "guest"} screenOptions={{ headerShown: false, animation: reducedMotion ? "none" : "fade", contentStyle: { backgroundColor: colors.page } }}>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="reset-password" />
        </Stack.Protected>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(ledger)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
