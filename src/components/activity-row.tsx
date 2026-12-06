import { StyleSheet, Text, View } from "react-native";
import { Icon } from "@/components/icon";
import { PressableScale } from "@/components/pressable-scale";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { formatINR } from "@/lib/currency";
import { indiaStamp, type FeedRow } from "@/lib/dashboard-feed";
import { categoryGlyph, categoryTone } from "@/theme/category-style";
import { font } from "@/theme/tokens";

const dayFormat = new Intl.DateTimeFormat("en-IN",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"});

// "Today" and "Yesterday" use the same India ledger calendar as the rest of the app.
function dayHeading(day: string) {
  const today = indiaStamp(new Date().toISOString()).day;
  if (day === today) return "Today";
  if (day === new Date(Date.parse(`${today}T00:00:00Z`) - 86400000).toISOString().slice(0,10)) return "Yesterday";
  return dayFormat.format(new Date(day));
}

export function SectionHeader({ day }: { day: string }) {
  const c = usePalette();
  return <Text accessibilityRole="header" style={{ color: c.secondary, fontFamily: font.strong, fontSize: 12, letterSpacing: 0.8,
    textTransform: "uppercase", paddingTop: 20, paddingBottom: 6 }}>{dayHeading(day)}</Text>;
}

export function RowSeparator() {
  const c = usePalette();
  return <View style={{ height: StyleSheet.hairlineWidth, marginLeft: 54, backgroundColor: c.hairline }} />;
}

export function ActivityRow({ row, open, accountId }: { row: FeedRow; open: () => void; accountId?: string }) {
  const c=usePalette(), { scheme }=useAppearance();
  const color=row.kind==="transfer"?c.transferText:row.kind==="income"?c.incomeText:c.expenseText;
  const tone=categoryTone(row.category,scheme);
  const sign = row.transfer && accountId ? (row.transfer.destination_account_id === accountId ? "+" : "−")
    : row.kind==="income"?"+":row.kind==="expense"?"−":"";
  return <PressableScale accessibilityRole="button" accessibilityHint="Open transaction details" scaleTo={0.985} onPress={open}
    innerStyle={{flexDirection:"row",alignItems:"center",gap:14,paddingVertical:12}}>
    <View style={{width:40,height:40,borderRadius:14,alignItems:"center",justifyContent:"center",
      backgroundColor:row.kind==="transfer"?c.accountWash:tone.wash}}>
      <Icon name={row.kind==="transfer"?"transfer":categoryGlyph(row.category)} size={19} color={row.kind==="transfer"?c.transferText:tone.glyph}/>
    </View>
    <View style={{flex:1,gap:3}}>
      <Text numberOfLines={1} style={{fontFamily:font.strong,fontSize:15.5,color:c.ink,letterSpacing:-0.2}}>{row.title}</Text>
      <Text numberOfLines={1} style={{fontSize:12.5,color:c.secondary}}>{row.category} · {row.account}</Text>
    </View>
    <View style={{maxWidth:"42%",alignItems:"flex-end",gap:3}}>
      <Text numberOfLines={1} style={{fontFamily:font.strong,fontSize:15.5,color,letterSpacing:-0.2}}>{sign}{formatINR(row.amount)}</Text>
      <Text style={{fontSize:12,color:c.secondary}}>{row.time.slice(0,5)}</Text>
    </View>
  </PressableScale>;
}
