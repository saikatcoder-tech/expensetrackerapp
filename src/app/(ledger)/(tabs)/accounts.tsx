import { useCallback, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { router } from "expo-router";
import { Screen } from "@/components/screen";
import { LedgerAction } from "@/components/ledger-action";
import { AccountCard } from "@/components/account-card";
import { BalanceHero } from "@/components/balance-hero";
import { ToolButton } from "@/components/month-selector";
import { Skeleton } from "@/components/skeleton";
import { useLedgerResource } from "@/hooks/use-dashboard";
import { usePalette } from "@/hooks/use-palette";
import { currentLedgerMonth, loadAccounts } from "@/lib/accounts";
import { formatExactINR } from "@/lib/currency";
import { layout } from "@/theme/tokens";

const CardGap = () => <View style={{height:14}}/>;

export default function Accounts() {
  const c = usePalette();
  const [archived,setArchived] = useState(false);
  const load = useCallback((signal: AbortSignal) => loadAccounts(currentLedgerMonth(),signal),[]);
  const { data, error, refresh, refreshing } = useLedgerResource(load);
  const active = data?.cards.filter(item=>!item.archived) ?? [];
  const hidden = data?.cards.filter(item=>item.archived) ?? [];
  return <Screen title="Accounts" header="accounts" renderList={(heading,inset,clearance) =>
    <FlatList data={archived ? [...active,...hidden] : active} keyExtractor={item=>item.id} ListHeaderComponent={heading}
      ListHeaderComponentStyle={{paddingBottom:14}}
      style={{flex:1}} contentContainerStyle={{width:"100%",alignSelf:"center",maxWidth:layout.maxWidth+2*inset,paddingHorizontal:inset,paddingTop:inset,paddingBottom:clearance}}
      ItemSeparatorComponent={CardGap}
      refreshControl={<RefreshControl refreshing={!!data && refreshing} onRefresh={refresh} tintColor={c.ink} colors={[c.ink]}/>}
      renderItem={({item})=><AccountCard account={item} monthly open={()=>router.push({pathname:"/account/[id]",params:{id:item.id}})}/>}
    />}>
    {data && <BalanceHero label="Current balance · Active accounts" value={formatExactINR(data.total)}>
      <Text style={{color:c.secondary,fontSize:13}}>{active.length} {active.length===1?"account":"accounts"}</Text>
    </BalanceHero>}
    <View style={{flexDirection:"row",flexWrap:"wrap",alignItems:"center",gap:8}}>
      <LedgerAction label="New account" icon="plus" onPress={()=>router.push("/new-account")}/>
      {!!hidden.length && <LedgerAction label={archived?"Hide archived":`Show archived (${hidden.length})`} icon="archive" selected={archived} onPress={()=>setArchived(!archived)}/>}
      <ToolButton label="Refresh accounts" icon="refresh" press={refresh}/>
    </View>
    {error ? <Text accessibilityRole="alert" style={{color:c.expenseText}}>
      {data ? "Refresh failed. Showing previously loaded accounts. " : "Could not load accounts. "}{error}
    </Text> : !data ? <View accessible accessibilityLabel="Loading accounts" accessibilityState={{busy:true}} style={{gap:14}}>
      <Skeleton height={128} radius={28}/><Skeleton height={150} radius={24}/>
    </View> : !active.length && !(archived && hidden.length) ? <Text style={{color:c.secondary}}>
      {hidden.length ? "No active accounts. Show archived accounts to view or restore them." : "Create your first account to start tracking its balance."}
    </Text> : null}
  </Screen>;
}
