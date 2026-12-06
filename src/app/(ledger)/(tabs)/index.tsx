import { useMemo, useState } from "react";
import { RefreshControl, SectionList, Text, TouchableOpacity, View } from "react-native";
import { Screen } from "@/components/screen";
import { Field } from "@/components/field";
import { Icon } from "@/components/icon";
import { LedgerAction } from "@/components/ledger-action";
import { FeedDetail } from "@/components/feed-detail";
import { MonthSelector, ToolButton } from "@/components/month-selector";
import { useDashboard } from "@/hooks/use-dashboard";
import { usePalette } from "@/hooks/use-palette";
import { formatExactINR, formatINR } from "@/lib/currency";
import { feedSections, indiaStamp, type FeedRow } from "@/lib/dashboard-feed";
import { font, layout } from "@/theme/tokens";

const dateLabel = new Intl.DateTimeFormat("en-IN",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"});
const kinds = ["all","income","expense","transfer"] as const;

function ActivityRow({ row, open }: { row: FeedRow; open: () => void }) {
  const c=usePalette();
  const color=row.kind==="transfer"?c.transferText:row.kind==="income"?c.incomeText:c.expenseText;
  const wash=row.kind==="transfer"?c.accountWash:row.kind==="income"?c.incomeWash:c.expenseWash;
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
      <Text style={{fontFamily:font.strong,color}}>{row.kind==="income"?"+":row.kind==="expense"?"−":""}{formatINR(row.amount)}</Text>
      <Text style={{fontSize:12,color:c.secondary}}>{row.time.slice(0,5)}</Text>
    </View>
  </TouchableOpacity>;
}

function MonthDashboard({month,change}:{month:string;change:(month:string)=>void}) {
  const c=usePalette();
  const {data,error,refresh,refreshing}=useDashboard(month);
  const [search,setSearch]=useState(""),[searchOpen,setSearchOpen]=useState(false),[filters,setFilters]=useState(false);
  const [kind,setKind]=useState<typeof kinds[number]>("all"),[detail,setDetail]=useState<FeedRow>();
  const sections=useMemo(()=>feedSections(data?.rows ?? [],search,kind),[data,search,kind]);
  return <>
    <Screen title="Dashboard" header="dashboard" renderList={(header,inset)=>
      <SectionList sections={sections} keyExtractor={row=>row.key} ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled" stickySectionHeadersEnabled={false}
        style={{flex:1}} contentContainerStyle={{width:"100%",alignSelf:"center",maxWidth:layout.maxWidth+2*inset,padding:inset,paddingBottom:24}}
        refreshControl={<RefreshControl refreshing={!!data && refreshing} onRefresh={refresh} tintColor={c.ink} colors={[c.ink]} />}
        renderSectionHeader={({section})=><Text accessibilityRole="header" style={{color:c.secondary,fontFamily:font.strong,paddingVertical:12}}>
          {dateLabel.format(new Date(section.title))}</Text>}
        renderItem={({item})=><ActivityRow row={item} open={()=>setDetail(item)}/>}
        ListEmptyComponent={data && !error ? <Text style={{color:c.secondary,paddingVertical:16}}>
          {data.rows.length?"No matching transactions. Change your search or filter.":"No transactions this month."}</Text>:undefined}
      />}>
      <MonthSelector month={month} change={change}/>
      {error ? <View className="gap-2"><Text accessibilityRole="alert" style={{color:c.expenseText}}>
        {data?"Refresh failed. Showing earlier figures. ":"Could not load dashboard. "}{error}</Text>
        <LedgerAction label="Try again" onPress={refresh}/></View>:null}
      {data ? <>
        <View style={{backgroundColor:c.surface,borderColor:c.line,borderWidth:1,borderRadius:layout.cardRadius,padding:layout.inset,gap:6}}>
          <Text style={{color:c.secondary}}>Current balance · Active accounts</Text>
          <Text style={{fontFamily:font.display,color:c.ink,fontSize:32,letterSpacing:-1}}>{formatExactINR(data.balance)}</Text>
          <View className="mt-2 flex-row flex-wrap gap-4 border-t pt-3" style={{borderColor:c.line}}>
            {(["income","expense"] as const).map(k=><View key={k} style={{flexGrow:1,gap:4}}>
              <Text style={{color:c.secondary}}>{k==="income"?"Income":"Expenses"}</Text>
              <Text style={{fontFamily:font.strong,color:k==="income"?c.incomeText:c.expenseText}}>{formatExactINR(data[k])}</Text>
            </View>)}
          </View>
        </View>
        <View className="flex-row items-center">
          <Text accessibilityRole="header" style={{flex:1,color:c.ink,fontFamily:font.strong,fontSize:18}}>Transactions</Text>
          <ToolButton label="Search transactions" icon="search" selected={searchOpen} press={()=>{setSearchOpen(!searchOpen);setSearch("")}}/>
          <ToolButton label="Filter transactions" icon="filters" selected={filters || kind!=="all"} press={()=>setFilters(!filters)}/>
          <ToolButton label="Refresh dashboard" icon="refresh" press={refresh}/>
        </View>
        {searchOpen && <Field label="Search" placeholder="Title, category or account" value={search} onChangeText={setSearch}/>}
        {filters && <View className="flex-row flex-wrap gap-2">{kinds.map(k=><LedgerAction key={k} label={k[0].toUpperCase()+k.slice(1)}
          selected={kind===k} onPress={()=>setKind(k)}/>)}</View>}
      </> : !error && <View accessible accessibilityLabel="Loading dashboard" accessibilityState={{busy:true}} style={{gap:12}}>
        {[112,44,44,44].map((height,i)=><View key={i} style={{height,borderRadius:12,backgroundColor:c.tint}}/>)}
      </View>}
    </Screen>
    {detail && data && <FeedDetail row={detail} owner={data.owner} accounts={data.accounts} close={()=>setDetail(undefined)} />}
  </>;
}

export default function Dashboard() {
  const [month,change]=useState(()=>indiaStamp(new Date().toISOString()).day.slice(0,7)+"-01");
  return <MonthDashboard key={month} month={month} change={change}/>;
}
