import { useEffect, useState, type ReactElement, type ReactNode } from "react";
import { Animated, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { Icon, type IconName } from "@/components/icon";
import { PressableScale } from "@/components/pressable-scale";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { haptic } from "@/lib/haptics";
import { categoryGlyph, categoryTone } from "@/theme/category-style";
import { font } from "@/theme/tokens";

export type EntryKind = "expense" | "income" | "transfer";
const kindLabel: Record<EntryKind, string> = { expense: "Expense", income: "Income", transfer: "Transfer" };

export function Choice({ label, icon, tone, selected, onPress, disabled }: {
  label: string; icon?: IconName; tone?: { wash: string; glyph: string }; selected?: boolean; onPress: () => void; disabled: boolean;
}) {
  const c = usePalette();
  return <PressableScale accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} feel="select" scaleTo={0.96}
    onPress={onPress} style={{ maxWidth: "100%" }}
    innerStyle={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 42, paddingLeft: icon ? 8 : 14, paddingRight: 14, borderRadius: 14,
      borderWidth: 1.5, borderColor: selected ? c.brand : "transparent", backgroundColor: selected ? c.brandSoft : c.field }}>
    {icon && <View style={{ width: 26, height: 26, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: tone?.wash ?? c.glassStrong }}>
      <Icon name={icon} size={14} color={tone?.glyph ?? c.ink} />
    </View>}
    <Text style={{ color: selected ? c.brandText : c.ink, fontFamily: font.strong, fontSize: 14.5, flexShrink: 1 }}>{label}</Text>
  </PressableScale>;
}

// Sliding selector: the thumb glides under the labels and takes the colour of the chosen kind.
export function Segmented({ options, value, isDisabled, onChange }: {
  options: readonly EntryKind[]; value: EntryKind; isDisabled: (option: EntryKind) => boolean; onChange: (option: EntryKind) => void;
}) {
  const c = usePalette();
  const { reducedMotion } = useAppearance();
  const [width, setWidth] = useState(0);
  const [slide] = useState(() => new Animated.Value(0));
  const segment = width ? (width - 8) / options.length : 0;
  const index = Math.max(0, options.indexOf(value));
  useEffect(() => {
    if (!segment) return;
    if (reducedMotion) slide.setValue(index * segment);
    else Animated.spring(slide, { toValue: index * segment, useNativeDriver: true, speed: 24, bounciness: 4 }).start();
  }, [index, segment, reducedMotion, slide]);
  const tones = { expense: c.expenseText, income: c.incomeText, transfer: c.transferText };
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)}
    style={{ flexDirection: "row", padding: 4, borderRadius: 18, backgroundColor: c.field, borderWidth: 1, borderColor: c.glassEdge }}>
    {segment > 0 && <Animated.View style={{ position: "absolute", left: 4, top: 4, bottom: 4, width: segment, borderRadius: 14, backgroundColor: c.glassStrong,
      borderWidth: 1, borderColor: c.glassBorder, shadowColor: c.glassShadow, shadowOpacity: 0.14, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
      transform: [{ translateX: slide }] }} />}
    {options.map(option => {
      const selected = option === value, disabled = isDisabled(option);
      return <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled}
        onPress={() => { if (!selected) { haptic("select"); onChange(option); } }}
        style={{ flex: 1, minHeight: 42, alignItems: "center", justifyContent: "center", opacity: disabled && !selected ? 0.5 : 1 }}>
        <Text style={{ fontFamily: font.strong, fontSize: 14.5, color: selected ? tones[option] : c.secondary }}>{kindLabel[option]}</Text>
      </Pressable>;
    })}
  </View>;
}

export function AmountEntry({ kind, ...props }: TextInputProps & { kind: EntryKind }) {
  const c = usePalette();
  const { scheme } = useAppearance();
  const tone = kind === "income" ? c.incomeText : kind === "transfer" ? c.transferText : c.expenseText;
  const caption = kind === "income" ? "Amount received" : kind === "transfer" ? "Amount to move" : "Amount spent";
  return <View style={{ alignItems: "center", gap: 2, paddingVertical: 8 }}>
    <Text style={{ color: c.secondary, fontSize: 13, fontFamily: font.strong }}>{caption}</Text>
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, alignSelf: "stretch" }}>
      <Text style={{ color: tone, fontFamily: font.display, fontSize: 34 }}>₹</Text>
      <TextInput accessibilityLabel="Amount (INR)" keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={c.muted}
        keyboardAppearance={scheme} selectionColor={c.brand} {...props}
        style={{ fontFamily: font.display, fontSize: 52, letterSpacing: -1.5, color: c.ink, minWidth: 96, maxWidth: "78%", padding: 0, textAlign: "center", outlineWidth: 0 }} />
    </View>
  </View>;
}

// Inputs inside a grouped surface stay borderless; the surface supplies the structure.
export function GroupInput({ label, ...props }: TextInputProps & { label: string }) {
  const c = usePalette();
  const { scheme } = useAppearance();
  return <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={c.muted} keyboardAppearance={scheme} selectionColor={c.brand}
    {...props} style={{ minHeight: 58, paddingHorizontal: 18, fontFamily: font.strong, fontSize: 16, color: c.ink, outlineWidth: 0 }} />;
}

export function RowDivider() {
  const c = usePalette();
  return <View style={{ height: StyleSheet.hairlineWidth * 2, marginLeft: 18, backgroundColor: c.hairline }} />;
}

export function GroupedRows({ rows }: { rows: ReactElement[] }) {
  return <>{rows.flatMap((row, index) => index ? [<RowDivider key={`divider-${index}`} />, row] : [row])}</>;
}

export function Picker({ label, selected, choices, disabled, select, children, expanded = false, icon }: {
  label: string; selected: string; choices: { id: string; name: string }[]; disabled: boolean;
  select: (id: string) => void; children?: ReactNode; expanded?: boolean; icon: IconName;
}) {
  const c = usePalette();
  const { scheme } = useAppearance();
  const [open, setOpen] = useState(expanded);
  const current = choices.find(item => item.id === selected);
  const isCategory = icon === "category";
  const currentTone = isCategory && current ? categoryTone(current.name, scheme) : undefined;
  return <View>
    <PressableScale accessibilityRole="button" accessibilityLabel={`${label}: ${current?.name ?? "Choose"}`}
      accessibilityState={{ expanded: open, disabled }} disabled={disabled} feel="select" scaleTo={0.99} onPress={() => setOpen(!open)}
      innerStyle={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 11, minHeight: 62 }}>
      <View style={{ width: 38, height: 38, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: currentTone?.wash ?? c.accountWash }}>
        <Icon name={isCategory && current ? categoryGlyph(current.name) : icon} size={18} color={currentTone?.glyph ?? c.transferText} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ color: c.secondary, fontSize: 12 }}>{label}</Text>
        <Text numberOfLines={1} style={{ color: current ? c.ink : c.muted, fontFamily: font.strong, fontSize: 15.5, letterSpacing: -0.2 }}>
          {current?.name ?? `Choose ${label.toLowerCase()}`}</Text>
      </View>
      <View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}><Icon name="expand" size={18} color={c.secondary} /></View>
    </PressableScale>
    {open && <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{choices.map(item => <Choice key={item.id} label={item.name} selected={selected === item.id}
        icon={isCategory ? categoryGlyph(item.name) : "wallet"} tone={isCategory ? categoryTone(item.name, scheme) : undefined}
        disabled={disabled} onPress={() => { select(item.id); setOpen(false); }} />)}</View>
      {children}
    </View>}
  </View>;
}

export function TextButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const c = usePalette();
  return <PressableScale accessibilityRole="button" disabled={disabled} scaleTo={0.96} onPress={onPress}
    style={{ alignSelf: "center", opacity: disabled ? 0.5 : 1 }} innerStyle={{ paddingVertical: 10, paddingHorizontal: 18 }}>
    <Text style={{ color: c.secondary, fontFamily: font.strong, fontSize: 15 }}>{label}</Text>
  </PressableScale>;
}
