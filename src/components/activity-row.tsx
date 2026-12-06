import { Text, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/icon";
import { usePalette } from "@/hooks/use-palette";
import { formatINR } from "@/lib/currency";
import type { FeedRow } from "@/lib/dashboard-feed";
import { font } from "@/theme/tokens";

export const activityDayLabel = new Intl.DateTimeFormat("en-IN",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"});

export function ActivityRow({ row, open, accountId }: { row: FeedRow; open: () => void; accountId?: string }) {
  const c=usePalette();
  const color=row.kind==="transfer"?c.transferText:row.kind==="income"?c.incomeText:c.expenseText;
  const wash=row.kind==="transfer"?c.accountWash:row.kind==="income"?c.incomeWash:c.expenseWash;
  const sign = row.transfer && accountId ? (row.transfer.destination_account_id === accountId ? "+" : "−")
    : row.kind==="income"?"+":row.kind==="expense"?"−":"";
  return <TouchableOpacity accessibilityRole="button" accessibilityHint="Open transaction details" activeOpacity={0.75} onPress={open}
    style={{flexDirection:"row",alignItems:"center",gap:10,backgroundColor:c.surface,borderBottomWidth:1,borderColor:c.line,padding:12}}>
    <View style={{padding:8,borderRadius:12,backgroundColor:wash}}>
      <Icon name={row.kind==="transfer"?"transfer":"category"} size={18} color={color}/>
    </View>
    <View style={{flex:1,gap:3}}>
      <Text numberOfLines={2} style={{fontFamily:font.strong,color:c.ink}}>{row.title}</Text>
      <Text numberOfLines={2} style={{fontSize:12,color:c.secondary}}>{row.category} · {row.account}</Text>
    </View>
    <View style={{maxWidth:"43%",alignItems:"flex-end",gap:3}}>
      <Text style={{fontFamily:font.strong,color}}>{sign}{formatINR(row.amount)}</Text>
      <Text style={{fontSize:12,color:c.secondary}}>{row.time.slice(0,5)}</Text>
    </View>
  </TouchableOpacity>;
}
