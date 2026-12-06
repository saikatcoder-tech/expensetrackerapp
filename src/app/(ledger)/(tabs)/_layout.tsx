import { Tabs } from "expo-router";
import { BlurTargetView } from "expo-blur";
import { useRef, type ComponentRef } from "react";
import { View } from "react-native";
import { AssistantFab } from "@/components/assistant-fab";
import { FloatingNav } from "@/components/floating-nav";
import { BlurTargetContext } from "@/components/glass";
import { useAppearance, usePalette } from "@/hooks/use-palette";

// Tabs render without a bar of their own; the floating navigation and assistant button
// overlay the screens, and blur whatever is scrolling underneath them.
export default function PrimaryTabs() {
  const colors = usePalette();
  const { reducedMotion } = useAppearance();
  const blurTarget = useRef<ComponentRef<typeof View>>(null);
  return <BlurTargetContext.Provider value={blurTarget}>
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
        <Tabs backBehavior="initialRoute" tabBar={() => null} screenOptions={{ headerShown: false, animation: reducedMotion ? "none" : "fade",
          sceneStyle: { backgroundColor: colors.page } }}>
          <Tabs.Screen name="index" /><Tabs.Screen name="accounts" />
        </Tabs>
      </BlurTargetView>
      <FloatingNav />
      <AssistantFab />
    </View>
  </BlurTargetContext.Provider>;
}
