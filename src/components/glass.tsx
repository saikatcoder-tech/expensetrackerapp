import { createContext, useContext, useId, type ComponentRef, type PropsWithChildren, type RefObject } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";
import { BlurView } from "expo-blur";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { layout } from "@/theme/tokens";

const safeId = (id: string) => `g${id.replace(/[^a-zA-Z0-9]/g, "")}`;
const passive: ViewStyle = { pointerEvents: "none" };

// Android can only blur what is wrapped in a BlurTargetView, so the tab layout
// shares that target with the floating navigation and the assistant button.
export const BlurTargetContext = createContext<RefObject<ComponentRef<typeof View> | null> | undefined>(undefined);
const supportsNativeBlur = (hasTarget: boolean) => Platform.OS !== "android" || (hasTarget && Number(Platform.Version) >= 31);

export type GradientStop = { color: string; opacity?: number };

export function GradientFill({ stops, from = [0, 0], to = [1, 1] }: { stops: GradientStop[]; from?: [number, number]; to?: [number, number] }) {
  const id = safeId(useId());
  return <Svg style={[StyleSheet.absoluteFill, passive]} width="100%" height="100%" preserveAspectRatio="none">
    <Defs>
      <LinearGradient id={id} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}>
        {stops.map((stop, index) => <Stop key={index} offset={stops.length > 1 ? index / (stops.length - 1) : 0}
          stopColor={stop.color} stopOpacity={stop.opacity ?? 1} />)}
      </LinearGradient>
    </Defs>
    <Rect width="100%" height="100%" fill={`url(#${id})`} />
  </Svg>;
}

export function Glow({ color, opacity = 0.5, style }: { color: string; opacity?: number; style: StyleProp<ViewStyle> }) {
  const id = safeId(useId());
  return <View style={[{ position: "absolute" }, passive, style]}>
    <Svg width="100%" height="100%">
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  </View>;
}

// A diffuse shadow that also works under translucent surfaces on Android,
// where elevation would show through the glass.
export function SoftShadow({ height = 44, inset = 22, opacity = 0.2 }: { height?: number; inset?: number; opacity?: number }) {
  const { glassShadow } = usePalette();
  return <Glow color={glassShadow} opacity={opacity} style={{ left: inset, right: inset, bottom: -height / 2 + 4, height }} />;
}

export function Backdrop() {
  const { backdrop } = usePalette();
  return <View style={[StyleSheet.absoluteFill, passive]}>
    <Glow color={backdrop.lavender} opacity={backdrop.strength} style={{ left: "-30%", top: "-14%", width: "115%", height: "50%" }} />
    <Glow color={backdrop.blue} opacity={backdrop.strength * 0.85} style={{ right: "-38%", top: "16%", width: "100%", height: "42%" }} />
    <Glow color={backdrop.champagne} opacity={backdrop.strength * 0.85} style={{ left: "-32%", bottom: "-6%", width: "105%", height: "44%" }} />
    <Glow color={backdrop.mint} opacity={backdrop.strength * 0.5} style={{ right: "-26%", bottom: "6%", width: "70%", height: "26%" }} />
  </View>;
}

export function GlassSurface({ radius = layout.cardRadius, blur = false, intensity = 55, fill, solidFill, style, children }: PropsWithChildren<{
  radius?: number; blur?: boolean; intensity?: number; fill?: string; solidFill?: string; style?: StyleProp<ViewStyle>;
}>) {
  const c = usePalette();
  const { scheme } = useAppearance();
  const target = useContext(BlurTargetContext);
  const real = blur && supportsNativeBlur(!!target);
  // Without real blur a clear fill would let text show through, so use a denser one.
  const background = blur && !real ? solidFill ?? c.glassStrong : fill ?? c.glass;
  return <View style={[{ borderRadius: radius, overflow: "hidden", borderWidth: 1, borderColor: c.glassEdge }, style]}>
    {real && <BlurView blurTarget={target} blurMethod={Platform.OS === "android" ? "dimezisBlurViewSdk31Plus" : undefined}
      tint={scheme} intensity={intensity} style={StyleSheet.absoluteFill} />}
    <View style={[StyleSheet.absoluteFill, passive, { backgroundColor: background }]} />
    <View style={[StyleSheet.absoluteFill, passive, { borderRadius: radius - 1, borderWidth: 1, borderColor: c.glassBorder }]} />
    {children}
  </View>;
}
