import { router, usePathname } from "expo-router";
import { useContext } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { GlassSurface, Glow, GradientFill, SoftShadow } from "@/components/glass";
import { Icon, type IconName } from "@/components/icon";
import { PressableScale } from "@/components/pressable-scale";
import { useKeyboardVisible } from "@/hooks/use-keyboard-visible";
import { usePalette } from "@/hooks/use-palette";
import { font } from "@/theme/tokens";

export const NAV = { height: 66, plus: 60, lift: 16, gap: 10, side: 20, maxWidth: 380, fab: 48 };

// Distances are measured from the bottom of the screen so scroll content can clear the bar and the assistant button.
export function useNavLayout() {
  const bottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const offset = Math.max(bottom, 8) + NAV.gap;
  return { offset, fabBottom: offset + NAV.height + 12, clearance: offset + NAV.height + 12 + NAV.fab + 12 };
}

function NavItem({ label, icon, selected, onPress }: { label: string; icon: IconName; selected: boolean; onPress: () => void }) {
  const c = usePalette();
  const color = selected ? c.brandText : c.secondary;
  return <PressableScale accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }} feel="select" scaleTo={0.92}
    onPress={onPress} fill style={{ flex: 1, height: "100%" }} innerStyle={{ alignItems: "center", justifyContent: "center", gap: 3 }}>
    <View style={{ width: 54, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center",
      backgroundColor: selected ? c.brandSoft : "transparent" }}>
      <Icon name={icon} color={color} size={21} weight={selected ? 2.1 : 1.8} />
    </View>
    <Text style={{ color, fontFamily: font.strong, fontSize: 11 }}>{label}</Text>
  </PressableScale>;
}

export function FloatingNav() {
  const c = usePalette();
  const { offset } = useNavLayout();
  const { width } = useWindowDimensions();
  const active = usePathname() === "/accounts" ? "accounts" : "index";
  const keyboard = useKeyboardVisible();
  if (keyboard) return null;
  const barWidth = Math.min(width - 2 * NAV.side, NAV.maxWidth);
  const plusTop = (NAV.height - NAV.plus) / 2;
  return <View style={{ position: "absolute", left: 0, right: 0, bottom: offset, alignItems: "center", pointerEvents: "box-none" }}>
    <View style={{ width: barWidth, height: NAV.height + NAV.lift, pointerEvents: "box-none" }}>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: NAV.height }}>
        <SoftShadow height={46} inset={26} opacity={0.22} />
        <GlassSurface blur radius={NAV.height / 2} fill={c.navFill} solidFill={c.navSolid} style={{ flex: 1, flexDirection: "row", alignItems: "center", paddingHorizontal: 8 }}>
          <NavItem label="Dashboard" icon="overview" selected={active === "index"} onPress={() => { if (active !== "index") router.navigate("/"); }} />
          <View style={{ width: NAV.plus + 4 }} />
          <NavItem label="Accounts" icon="wallet" selected={active === "accounts"} onPress={() => { if (active !== "accounts") router.navigate("/accounts"); }} />
        </GlassSurface>
      </View>
      <View style={{ position: "absolute", top: plusTop, left: (barWidth - NAV.plus) / 2, width: NAV.plus, height: NAV.plus }}>
        <Glow color={c.glassShadow} opacity={0.3} style={{ left: -14, top: 2, width: NAV.plus + 28, height: NAV.plus + 30 }} />
        <Glow color={c.brand} opacity={0.45} style={{ left: -18, top: -14, width: NAV.plus + 36, height: NAV.plus + 36 }} />
        <PressableScale accessibilityRole="button" accessibilityLabel="Add transaction" feel="light" scaleTo={0.9} fill
          onPress={() => router.navigate("/add-transaction")} style={{ width: NAV.plus, height: NAV.plus }}
          innerStyle={{ alignItems: "center", justifyContent: "center", borderRadius: NAV.plus / 2, overflow: "hidden", backgroundColor: c.brand,
            borderWidth: 1.5, borderColor: "rgba(255,255,255,0.4)" }}>
          <GradientFill stops={[{ color: c.brand }, { color: c.brandEnd }]} from={[0, 0]} to={[1, 1]} />
          <View><Icon name="plus" color={c.onBrand} size={28} weight={2.3} /></View>
        </PressableScale>
      </View>
    </View>
  </View>;
}
