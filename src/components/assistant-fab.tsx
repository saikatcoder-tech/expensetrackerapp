import { router } from "expo-router";
import { View } from "react-native";
import { GlassSurface, Glow } from "@/components/glass";
import { Icon } from "@/components/icon";
import { NAV, useNavLayout } from "@/components/floating-nav";
import { PressableScale } from "@/components/pressable-scale";
import { useKeyboardVisible } from "@/hooks/use-keyboard-visible";
import { usePalette } from "@/hooks/use-palette";

// Absolutely positioned overlay: it never takes space in a screen's layout.
export function AssistantFab() {
  const c = usePalette();
  const { fabBottom } = useNavLayout();
  const keyboard = useKeyboardVisible();
  if (keyboard) return null;
  return <View style={{ position: "absolute", right: 16, bottom: fabBottom, width: NAV.fab, height: NAV.fab }}>
    <Glow color={c.aiText} opacity={0.22} style={{ left: -14, top: -6, width: NAV.fab + 28, height: NAV.fab + 28 }} />
    <PressableScale accessibilityRole="button" accessibilityLabel="Open AI assistant" feel="light" scaleTo={0.9} fill
      onPress={() => router.navigate("/assistant")} style={{ width: NAV.fab, height: NAV.fab }}>
      <GlassSurface blur radius={NAV.fab / 2} intensity={45} fill={c.fabFill} solidFill={c.fabSolid}
        style={{ width: NAV.fab, height: NAV.fab, alignItems: "center", justifyContent: "center" }}>
        <View><Icon name="assistant" color={c.aiText} size={22} /></View>
      </GlassSurface>
    </PressableScale>
  </View>;
}
