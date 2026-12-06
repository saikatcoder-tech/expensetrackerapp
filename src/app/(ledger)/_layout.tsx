import { Tabs } from "expo-router";
import { Icon } from "@/components/icon";
import { font } from "@/theme/tokens";
import { useAppearance, usePalette } from "@/hooks/use-palette";

export default function LedgerLayout() {
  const colors = usePalette();
  const { reducedMotion } = useAppearance();
  return (
      <Tabs screenOptions={{
        headerShown: false,
        animation: reducedMotion ? "none" : "fade",
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line, elevation: 0 },
        tabBarLabelStyle: { fontFamily: font.strong },
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        sceneStyle: { backgroundColor: colors.page },
      }}>
        <Tabs.Screen name="index" options={{ title: "Overview", tabBarIcon: ({ color }) => <Icon name="overview" color={color} /> }} />
        <Tabs.Screen name="activity" options={{ title: "Activity", tabBarIcon: ({ color }) => <Icon name="activity" color={color} /> }} />
        <Tabs.Screen name="planning" options={{ title: "Planning", tabBarIcon: ({ color }) => <Icon name="planning" color={color} /> }} />
        <Tabs.Screen name="assistant" options={{ title: "Assistant", tabBarIcon: ({ color, focused }) => <Icon name="assistant" color={focused ? colors.aiText : color} /> }} />
      </Tabs>
  );
}
