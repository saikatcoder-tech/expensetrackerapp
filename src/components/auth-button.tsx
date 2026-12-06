import { ActivityIndicator, Text, View } from "react-native";
import { GradientFill } from "@/components/glass";
import { PressableScale } from "@/components/pressable-scale";
import { usePalette } from "@/hooks/use-palette";
import { font } from "@/theme/tokens";

export function AuthButton({ label, busy, onPress }: { label: string; busy: boolean; onPress: () => void }) {
  const colors = usePalette();
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy, disabled: busy }}
      disabled={busy} scaleTo={0.97} onPress={onPress} style={{ opacity: busy ? 0.8 : 1 }}
      innerStyle={{ borderRadius: 18, backgroundColor: colors.brand, shadowColor: colors.brand, shadowOpacity: 0.34, shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 }, elevation: 6 }}>
      <View style={{ minHeight: 56, borderRadius: 18, overflow: "hidden", alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}>
        <GradientFill stops={[{ color: colors.brand }, { color: colors.brandEnd }]} from={[0, 0]} to={[1, 1]} />
        <View>{busy ? <ActivityIndicator color={colors.onBrand} /> :
          <Text style={{ fontSize: 17, fontFamily: font.strong, color: colors.onBrand, letterSpacing: -0.2 }}>{label}</Text>}</View>
      </View>
    </PressableScale>
  );
}
