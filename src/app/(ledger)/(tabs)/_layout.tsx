import { Tabs, router } from "expo-router";
import { Pressable, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/icon";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { font } from "@/theme/tokens";

export default function PrimaryTabs() {
  const colors = usePalette();
  const { reducedMotion } = useAppearance();
  return <Tabs backBehavior="initialRoute" screenOptions={{ headerShown: false, animation: reducedMotion ? "none" : "fade",
    sceneStyle: { backgroundColor: colors.page } }} tabBar={({ state }) => {
    function tab(name: "index" | "accounts", label: string) {
      const selected = state.routes[state.index].name === name;
      const color = selected ? colors.ink : colors.secondary;
      return <Pressable accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }}
        onPress={() => { if (!selected) router.navigate(name === "index" ? "/" : "/accounts"); }}
        style={{ flex: 1, minHeight: 52, alignItems: "center", justifyContent: "center", gap: 3 }}>
        <Icon name={name === "index" ? "overview" : "wallet"} color={color} size={21} />
        <Text style={{ color, fontFamily: font.strong, fontSize: 12 }}>{label}</Text>
      </Pressable>;
    }
    return <SafeAreaView edges={["bottom","left","right"]} style={{ backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.line }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 4 }}>
        {tab("index", "Dashboard")}
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Add transaction" activeOpacity={0.75}
          onPress={() => router.navigate("/add-transaction")}
          style={{ width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center",
            backgroundColor: colors.ink }}><Icon name="plus" color={colors.surface} size={26} /></TouchableOpacity>
        {tab("accounts", "Accounts")}
      </View>
    </SafeAreaView>;
  }}>
    <Tabs.Screen name="index" /><Tabs.Screen name="accounts" />
  </Tabs>;
}
