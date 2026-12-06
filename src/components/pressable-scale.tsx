import { useState, type PropsWithChildren } from "react";
import { Animated, Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { useAppearance } from "@/hooks/use-palette";
import { haptic, type Feel } from "@/lib/haptics";

// Static styles on purpose: callback-style Pressable styles rendered incorrectly in Expo Go.
export function PressableScale({ children, style, innerStyle, scaleTo = 0.96, feel, fill = false, onPress, ...rest }: PropsWithChildren<
  Omit<PressableProps, "style" | "children"> & { style?: StyleProp<ViewStyle>; innerStyle?: StyleProp<ViewStyle>; scaleTo?: number; feel?: Feel; fill?: boolean }
>) {
  const { reducedMotion } = useAppearance();
  const [scale] = useState(() => new Animated.Value(1));
  function animate(toValue: number) {
    if (reducedMotion) return;
    Animated.spring(scale, { toValue, useNativeDriver: true, speed: 40, bounciness: 5 }).start();
  }
  return <Pressable {...rest} style={style} onPressIn={() => animate(scaleTo)} onPressOut={() => animate(1)}
    onPress={event => { if (feel) haptic(feel); onPress?.(event); }}>
    <Animated.View style={[fill && { width: "100%", height: "100%" }, innerStyle, { transform: [{ scale }] }]}>{children}</Animated.View>
  </Pressable>;
}
