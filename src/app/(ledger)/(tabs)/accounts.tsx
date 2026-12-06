import { useCallback, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { router } from "expo-router";
import { Screen } from "@/components/screen";
import { LedgerAction } from "@/components/ledger-action";
import { AccountCard } from "@/components/account-card";
import { ToolButton } from "@/components/month-selector";
import { useLedgerResource } from "@/hooks/use-dashboard";
import { usePalette } from "@/hooks/use-palette";
import { currentLedgerMonth, loadAccounts } from "@/lib/accounts";
import { formatExactINR } from "@/lib/currency";
import { font, layout } from "@/theme/tokens";

export default function Accounts() {
  const c = usePalette();
  const [archived,setArchived] = useState(false);
  const load = useCallback((signal: AbortSignal) => loadAccounts(currentLedgerMonth(),signal),[]);
  const { data, error, refresh, refreshing } = useLedgerResource(load);
  const active = data?.cards.filter(item=>!item.archived) ?? [];
  const hidden = data?.cards.filter(item=>item.archived) ?? [];
  return <Screen title="Accounts" header="accounts" renderList={(heading,inset) =>
    <FlatList data={archived ? [...active,...hidden] : active} keyExtractor={item=>item.id} ListHeaderComponent={heading}
      style={{flex:1}} contentContainerStyle={{width:"100%",alignSelf:"center",maxWidth:layout.maxWidth+2*inset,padding:inset,gap:12}}
      ItemSeparatorComponent={()=><View style={{height:10}}/>}
      refreshControl={<RefreshControl refreshing={!!data && refreshing} onRefresh={refresh} tintColor={c.ink} colors={[c.ink]}/>}
      renderItem={({item})=><AccountCard account={item} monthly open={()=>router.push({pathname:"/account/[id]",params:{id:item.id}})}/>}
    />}>
    {data && <View style={{backgroundColor:c.surface,borderColor:c.line,borderWidth:1,borderRadius:layout.cardRadius,padding:layout.inset,gap:5}}>
      <Text style={{color:c.secondary}}>Current balance · Active accounts</Text>
      <Text style={{color:c.ink,fontFamily:font.display,fontSize:32}}>{formatExactINR(data.total)}</Text>
      <Text style={{color:c.secondary}}>{active.length} {active.length===1?"account":"accounts"}</Text>
    </View>}
    <View style={{flexDirection:"row",flexWrap:"wrap",alignItems:"center",gap:8}}>
      <LedgerAction label="+ New account" onPress={()=>router.push("/new-account")}/>
      {!!hidden.length && <LedgerAction label={archived?"Hide archived":`Show archived (${hidden.length})`} selected={archived} onPress={()=>setArchived(!archived)}/>}
      <ToolButton label="Refresh accounts" icon="refresh" press={refresh}/>
    </View>
    {error ? <Text accessibilityRole="alert" style={{color:c.expenseText}}>
      {data ? "Refresh failed. Showing previously loaded accounts. " : "Could not load accounts. "}{error}
    </Text> : !data ? <View accessible accessibilityLabel="Loading accounts" accessibilityState={{busy:true}} style={{gap:12}}>
      {[100,140].map(height=><View key={height} style={{height,borderRadius:layout.cardRadius,backgroundColor:c.tint}}/>)}
    </View> : !active.length && !(archived && hidden.length) ? <Text style={{color:c.secondary}}>
      {hidden.length ? "No active accounts. Show archived accounts to view or restore them." : "Create your first account to start tracking its balance."}
    </Text> : null}
  </Screen>;
}
