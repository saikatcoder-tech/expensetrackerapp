import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RefreshControl, SectionList, Text, View } from "react-native";
import { router, useLocalSearchParams, usePreventRemove } from "expo-router";
import { AccountCard, AccountFlow } from "@/components/account-card";
import { AccountEditor } from "@/components/account-editor";
import { ActivityRow, activityDayLabel } from "@/components/activity-row";
import { FeedDetail } from "@/components/feed-detail";
import { LedgerAction } from "@/components/ledger-action";
import { LedgerNotice, useLedgerNotice } from "@/components/ledger-notice";
import { MonthSelector, ToolButton } from "@/components/month-selector";
import { Panel } from "@/components/dashboard-panel";
import { Screen } from "@/components/screen";
import { useLedgerResource } from "@/hooks/use-dashboard";
import { usePalette } from "@/hooks/use-palette";
import { currentLedgerMonth, loadAccounts, manageAccount } from "@/lib/accounts";
import { feedSections, type FeedRow } from "@/lib/dashboard-feed";
import { font, layout } from "@/theme/tokens";

function close() {
  if (router.canGoBack()) router.back();
  else router.replace("/accounts");
}

type Action = "archive"|"restore"|"delete";
const management = {
  archive: { title:"Archive this account?", detail:"It will no longer count toward the combined balance or appear in new entry pickers. Its history stays available.", done:"Account archived." },
  restore: { title:"Restore this account?", detail:"It will count toward the combined balance again and be available for new entries.", done:"Account restored." },
  delete: { title:"Permanently delete this account?", detail:"Only accounts without transactions or transfers can be deleted. Archive instead to keep the account and its history.", done:"Account deleted." },
};

function AccountMonth({id,month,change}: {id:string;month:string;change:(value:string)=>void}) {
  const c = usePalette(), show = useLedgerNotice();
  const load = useCallback((signal:AbortSignal)=>loadAccounts(month,signal,id),[month,id]);
  const { data,error,refresh,refreshing } = useLedgerResource(load);
  const [detail,setDetail] = useState<FeedRow>(), [mode,setMode] = useState<"history"|"edit"|Action>("history");
  const [busy,setBusy] = useState(false), [actionError,setActionError] = useState("");
  const [deleted,setDeleted] = useState(false);
  const writing = useRef(false);
  const account = data?.cards.find(item=>item.id===id);
  const sections = useMemo(()=>feedSections(data?.rows ?? [],"","all"),[data]);
  usePreventRemove(busy);
  useEffect(()=>{
    if (deleted && !busy) close();
  },[deleted,busy]);

  function choose(value: typeof mode) {
    setActionError("");
    setMode(value);
  }

  async function confirm(action: Action) {
    if (!data || !account || writing.current) return;
    writing.current=true; setBusy(true); setActionError("");
    try {
      await manageAccount(data.owner,id,action);
      show(management[action].done);
      if (action === "delete") setDeleted(true);
      else setMode("history");
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not update the account.");
    } finally {
      writing.current=false; setBusy(false);
    }
  }

  if (account && mode !== "history") {
    return <Screen title={account.name} header="back" onBack={()=>choose("history")} closeDisabled={busy}>
      {mode==="edit" ? <AccountEditor account={account} cancel={()=>choose("history")} onBusy={setBusy}
        saved={()=>{show("Account updated.");choose("history");}}/> :
        <Panel title={management[mode].title}>
          <Text style={{color:c.secondary}}>{management[mode].detail}</Text>
          {actionError && <Text accessibilityRole="alert" style={{color:c.expenseText}}>{actionError}</Text>}
          {mode==="delete" && !account.archived && <LedgerAction label="Archive instead" disabled={busy} onPress={()=>choose("archive")}/>}
          <LedgerAction label={busy ? "Saving…" : `Confirm ${mode}`} disabled={busy} onPress={()=>confirm(mode)}/>
          <LedgerAction label="Cancel" disabled={busy} onPress={()=>choose("history")}/>
        </Panel>}
    </Screen>;
  }

  return <>
    <Screen title={account?.name ?? "Account"} header="back" onBack={close} renderList={(heading,inset)=>
      <SectionList sections={account ? sections : []} keyExtractor={row=>row.key} ListHeaderComponent={heading}
        stickySectionHeadersEnabled={false} style={{flex:1}}
        contentContainerStyle={{width:"100%",alignSelf:"center",maxWidth:layout.maxWidth+2*inset,padding:inset,paddingBottom:24}}
        refreshControl={<RefreshControl refreshing={!!data && refreshing} onRefresh={refresh} tintColor={c.ink} colors={[c.ink]}/>}
        renderSectionHeader={({section})=><Text accessibilityRole="header" style={{color:c.secondary,fontFamily:font.strong,paddingVertical:12}}>
          {activityDayLabel.format(new Date(section.title))}</Text>}
        renderItem={({item})=><ActivityRow row={item} accountId={id} open={()=>setDetail(item)}/>}
        ListEmptyComponent={account && !error ? <Text style={{color:c.secondary,paddingVertical:16}}>No activity for this month.</Text> : undefined}
      />}>
      <LedgerNotice/>
      {error && <Text accessibilityRole="alert" style={{color:c.expenseText}}>
        {account ? "Refresh failed. Showing previously loaded figures. " : "Could not load account. "}{error}
      </Text>}
      {account ? <>
        <AccountCard account={account}/>
        {account.account_type !== "unassigned" && <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
          <LedgerAction label="Edit account" onPress={()=>choose("edit")}/>
          <LedgerAction label={account.archived?"Restore":"Archive"} onPress={()=>choose(account.archived?"restore":"archive")}/>
          <LedgerAction label="Delete account" onPress={()=>choose("delete")}/>
        </View>}
      </> : !error && <Text style={{color:c.secondary}} accessibilityLiveRegion="polite">
        {data ? "This account is no longer available." : "Loading account…"}
      </Text>}
      {(!data || account) && <MonthSelector month={month} change={change}/>}
      {account && <AccountFlow income={account.income} expense={account.expense} monthly/>}
      <View style={{flexDirection:"row",alignItems:"center"}}>
        {account && <Text accessibilityRole="header" style={{flex:1,color:c.ink,fontFamily:font.strong,fontSize:18}}>Transactions</Text>}
        <ToolButton label="Refresh account" icon="refresh" press={refresh}/>
      </View>
    </Screen>
    {detail && data && <FeedDetail row={detail} owner={data.owner} accounts={data.cards} close={()=>setDetail(undefined)}/>}
  </>;
}

export default function AccountDetails() {
  const { id } = useLocalSearchParams<{id:string}>();
  const [month,change] = useState(currentLedgerMonth);
  if (typeof id !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return <Screen title="Account unavailable" header="back" onBack={close}/>;
  }
  return <AccountMonth key={`${id}:${month}`} id={id.toLowerCase()} month={month} change={change}/>;
}
