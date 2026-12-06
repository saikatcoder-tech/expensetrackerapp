import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFonts } from "expo-font";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from "react";
import { AccessibilityInfo, useColorScheme } from "react-native";
import { palettes } from "@/theme/tokens";

export type Mode = "system" | "light" | "dark";
const storageKey = "pocket-ledger:appearance";
const Theme = createContext<{
  mode: Mode; scheme: "light" | "dark"; change: (mode: Mode) => Promise<void>;
  ready: boolean; saving: boolean; error: string; reducedMotion: boolean;
} | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [mode, setMode] = useState<Mode>("system");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const [error, setError] = useState("");
  const [reducedMotion, setReducedMotion] = useState(true);
  useEffect(() => {
    let current = true;
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", value => {
      current = false;
      setReducedMotion(value);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (current) setReducedMotion(value);
    }).catch(() => console.warn("Could not read motion preference; animations remain disabled."));
    return () => { current = false; subscription.remove(); };
  }, []);
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey).then(value => {
      if (!active) return;
      if (value === "dark" || value === "light" || value === "system") setMode(value);
      else if (value !== null) setError("Saved appearance was invalid. Choose a new preference.");
    }).catch(() => { if (active) setError("Could not load your saved appearance."); })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);
  async function change(next: Mode) {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    try {
      await AsyncStorage.setItem(storageKey, next);
      setMode(next);
      setError("");
    } catch { setError("Could not save appearance. Please try again."); }
    finally { writing.current = false; setSaving(false); }
  }
  const scheme = mode === "system" ? (loaded && system === "dark" ? "dark" : "light") : mode;
  return <Theme.Provider value={{ mode, scheme, change, ready: loaded && (fontsLoaded || !!fontError), saving, reducedMotion,
    error: error || (fontError ? "Inter could not load. Using your device font." : "") }}>{children}</Theme.Provider>;
}

export function useAppearance() {
  const theme = useContext(Theme);
  if (!theme) throw new Error("ThemeProvider is missing.");
  return theme;
}
export function usePalette() { return palettes[useAppearance().scheme]; }
