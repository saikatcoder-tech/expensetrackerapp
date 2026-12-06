import { StyleSheet, Text, View } from "react-native";
import { AmountText, FlowPair } from "@/components/balance-hero";
import { Glow, GradientFill } from "@/components/glass";
import { Icon } from "@/components/icon";
import { PressableScale } from "@/components/pressable-scale";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { accountTypes, type AccountCardData } from "@/lib/accounts";
import { formatExactINR } from "@/lib/currency";
import { accountColours, font } from "@/theme/tokens";

export const accountIcons = { bank:"Bank", cash:"Cash", digital:"Digital", wallet:"Wallet", credit:"Card", category:"Tag" };
export const defaultAccountIcons = { bank:"bank", cash:"cash", wallet:"digital", credit:"credit", other:"wallet", unassigned:"wallet" } as const;

function isAccountIcon(value: string): value is keyof typeof accountIcons {
  return Object.hasOwn(accountIcons,value);
}

export function AccountCard({ account, monthly = false, open }: { account: AccountCardData; monthly?: boolean; open?: () => void }) {
  const c = usePalette(), { scheme } = useAppearance();
  const swatch = accountColours.find(item => item.colour.toLowerCase() === account.colour.toLowerCase()) ?? accountColours[0];
  const icon = isAccountIcon(account.icon) ? account.icon : defaultAccountIcons[account.account_type];
  const stops = scheme === "dark" ? [swatch.dark, swatch.dark2] : [swatch.light, swatch.light2];
  const card = <View style={{ borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: c.glassEdge, padding: 18, gap: 14, opacity: account.archived ? 0.78 : 1 }}>
    <GradientFill stops={stops.map(color => ({ color }))} from={[0, 0]} to={[1, 1]} />
    <Glow color="#FFFFFF" opacity={c.heroGlow * 0.6} style={{ right: -40, top: -64, width: 190, height: 190 }} />
    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.heroVeil, pointerEvents: "none" }]} />
    <View style={[StyleSheet.absoluteFill, { borderRadius: 23, borderWidth: 1, borderColor: c.glassBorder, pointerEvents: "none" }]} />
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={{ width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: `${swatch.colour}33` }}>
        <Icon name={icon} color={c.ink} size={19} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={{ color: c.ink, fontFamily: font.strong, fontSize: 17, letterSpacing: -0.3 }}>{account.name}</Text>
        <Text numberOfLines={1} style={{ color: c.secondary, fontSize: 12.5 }}>{account.custom_type ?? accountTypes[account.account_type]}{account.archived ? " · Archived" : ""}</Text>
      </View>
      {open && <Icon name="next" color={c.secondary} size={18} />}
    </View>
    {account.balance === undefined ? <Text style={{ color: c.secondary, fontFamily: font.strong, fontSize: 20 }}>Not open yet</Text>
      : <AmountText value={formatExactINR(account.balance)} size={30} />}
    {monthly && <FlowPair income={account.income} expense={account.expense} compact />}
  </View>;
  return open ? <PressableScale accessibilityRole="button" accessibilityLabel={`${account.name} account`} accessibilityHint="Open account details"
    scaleTo={0.985} onPress={open}>{card}</PressableScale> : card;
}
