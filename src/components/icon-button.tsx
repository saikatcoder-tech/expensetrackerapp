import { Icon, type IconName } from "@/components/icon";
import { PressableScale } from "@/components/pressable-scale";
import { usePalette } from "@/hooks/use-palette";

export function IconButton({ icon, label, onPress, disabled = false, selected = false, size = 44, quiet = false }: {
  icon: IconName; label: string; onPress: () => void; disabled?: boolean; selected?: boolean; size?: number; quiet?: boolean;
}) {
  const c = usePalette();
  return <PressableScale accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected, disabled }} disabled={disabled}
    feel="select" scaleTo={0.9} fill onPress={onPress} style={{ width: size, height: size, opacity: disabled ? 0.5 : 1 }}
    innerStyle={{ alignItems: "center", justifyContent: "center", borderRadius: size / 2,
      backgroundColor: selected ? c.brandSoft : quiet ? "transparent" : c.glass,
      borderWidth: quiet && !selected ? 0 : 1, borderColor: selected ? c.brand : c.glassEdge }}>
    <Icon name={icon} color={selected ? c.brandText : c.ink} size={Math.round(size * 0.45)} />
  </PressableScale>;
}
