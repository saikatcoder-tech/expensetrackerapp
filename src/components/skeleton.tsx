import { useEffect, useState } from "react";
import { Animated, type DimensionValue } from "react-native";
import { useAppearance, usePalette } from "@/hooks/use-palette";

// A slow, restrained pulse; it stands still when the device asks for reduced motion.
export function Skeleton({ height, radius = 14, width = "100%" }: { height: number; radius?: number; width?: DimensionValue }) {
  const c = usePalette();
  const { reducedMotion } = useAppearance();
  const [opacity] = useState(() => new Animated.Value(0.6));
  useEffect(() => {
    if (reducedMotion) return;
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 900, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0.6, duration: 900, useNativeDriver: true }),
    ]));
    pulse.start();
    return () => pulse.stop();
  }, [opacity, reducedMotion]);
  return <Animated.View style={{ height, width, borderRadius: radius, backgroundColor: c.tint, opacity }} />;
}
