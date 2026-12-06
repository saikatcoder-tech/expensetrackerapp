import { useState } from "react";
import { Modal, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Screen } from "@/components/screen";
import { Panel } from "@/components/dashboard-panel";
import { Field } from "@/components/field";
import { LedgerAction } from "@/components/ledger-action";
import { CategoryLoader } from "@/components/category-loader";
import { TransactionEditor } from "@/components/transaction-editor";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import type { FeedRow, AccountLabel } from "@/lib/dashboard-feed";
import { changeTransfer, deleteEntry } from "@/lib/transactions";
import { formatINR } from "@/lib/currency";
import { parseAmount, validDate } from "@/lib/ledger-input";
import { rupeeInput } from "@/lib/planning-math";

export function FeedDetail({row,owner,accounts,close}:{row:FeedRow;owner:string;accounts:AccountLabel[];close:()=>void}) {
  const c=usePalette(), {reducedMotion}=useAppearance();
  const [mode,setMode]=useState<"view"|"edit"|"delete">("view");
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const [amount,setAmount]=useState(rupeeInput(row.amount)),[day,setDay]=useState(row.day),[time,setTime]=useState(row.time);
  const [source,setSource]=useState(row.transfer?.source_account_id),[dest,setDest]=useState(row.transfer?.destination_account_id);
  async function submit() {
    if(busy) return;
    setBusy(true);setError("");
    try {
      if(mode==="delete") {
        if(row.transfer) await changeTransfer(owner,row.transfer.id);
        else await deleteEntry(owner,row.posting.id);
      } else if(row.transfer) {
        if(!source || !dest || source===dest) throw new Error("Choose two different accounts.");
        if(!validDate(day) || !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/.test(time)) throw new Error("Enter a valid date and 24-hour time.");
        await changeTransfer(owner,row.transfer.id,{amount_paise:parseAmount(amount),source_account_id:source,destination_account_id:dest,
          transferred_at:`${day}T${time}+05:30`});
      }
      close();
    } catch(cause){setError(cause instanceof Error ? cause.message : "Change not saved. Try again.");}
    finally{setBusy(false);}
  }
  return <Modal visible animationType={reducedMotion?"none":"slide"} onRequestClose={()=>{if(!busy)close()}}>
    <SafeAreaProvider><Screen title="Transaction details" header="detail" bottomInset>
      {mode==="edit" && row.posting ? <CategoryLoader>{(data,append)=><TransactionEditor owner={data.owner} categories={data.categories}
        entry={row.posting} posting={row.posting} accounts={accounts} onCategory={append} onSaved={close} onCancel={()=>setMode("view")} />}</CategoryLoader> :
        <Panel title={mode==="delete"?"Delete this entry?":row.title}>
          <Text style={{color:c.ink,fontSize:22}}>{formatINR(row.amount)}</Text>
          <Text style={{color:c.secondary}}>{row.kind} · {row.category}{"\n"}{row.account}{"\n"}{row.day} · {row.time.slice(0,8)} IST</Text>
          {row.posting?.note ? <Text style={{color:c.ink}}>{row.posting.note}</Text>:null}
          {mode==="view" ? <View className="flex-row flex-wrap gap-2">
            <LedgerAction label="Edit" onPress={()=>setMode("edit")} /><LedgerAction label="Delete" onPress={()=>setMode("delete")} />
          </View> : <>
            {mode==="edit" ? <>
              <Field label="Amount (INR)" keyboardType="decimal-pad" editable={!busy} value={amount} onChangeText={setAmount}/>
              <Field label="Date (YYYY-MM-DD)" editable={!busy} value={day} onChangeText={setDay}/>
              <Field label="Time (24-hour IST)" editable={!busy} value={time} onChangeText={setTime}/>
              {(["From","To"] as const).map(label=><View key={label} className="gap-2"><Text style={{color:c.ink}}>{label} account</Text>
                <View className="flex-row flex-wrap gap-2">{accounts.filter(a=>!a.archived).map(a=><LedgerAction key={a.id} label={a.name}
                  disabled={busy} selected={(label==="From"?source:dest)===a.id} onPress={()=>label==="From"?setSource(a.id):setDest(a.id)}/>)}</View></View>)}
            </> : <Text style={{color:c.secondary}}>This cannot be undone.</Text>}
            <LedgerAction label={busy?"Saving…":mode==="delete"?"Confirm delete":"Save transfer"} disabled={busy} onPress={submit}/>
            <LedgerAction label="Cancel" disabled={busy} onPress={()=>{setError("");setMode("view")}}/>
          </>}
          {error ? <Text accessibilityRole="alert" style={{color:c.expenseText}}>{error}</Text>:null}
        </Panel>}
      <LedgerAction label="Close details" onPress={close} disabled={busy}/>
    </Screen></SafeAreaProvider>
  </Modal>;
}
