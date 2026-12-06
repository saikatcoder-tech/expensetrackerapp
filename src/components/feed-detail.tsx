import { useRef, useState } from "react";
import { Modal, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Screen } from "@/components/screen";
import { Panel } from "@/components/dashboard-panel";
import { LedgerAction } from "@/components/ledger-action";
import { CategoryLoader } from "@/components/category-loader";
import { TransactionEditor } from "@/components/transaction-editor";
import { useLedgerNotice } from "@/components/ledger-notice";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import type { FeedRow, AccountLabel } from "@/lib/dashboard-feed";
import { changeTransfer, deleteEntry } from "@/lib/transactions";
import { formatINR } from "@/lib/currency";

export function FeedDetail({row,owner,accounts,close}:{row:FeedRow;owner:string;accounts:AccountLabel[];close:()=>void}) {
  const c=usePalette(), {reducedMotion}=useAppearance();
  const show=useLedgerNotice();
  const [mode,setMode]=useState<"view"|"edit"|"delete">("view");
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const deleting=useRef(false);
  const note=row.posting?.note ?? row.transfer?.note;
  function saved(message:string) {
    show(message);
    close();
  }
  async function remove() {
    if (deleting.current) return;
    deleting.current=true;setBusy(true);setError("");
    try {
      if (row.transfer) await changeTransfer(owner,row.transfer.id);
      else await deleteEntry(owner,row.posting.id);
      saved("Entry deleted.");
    } catch(cause) { setError(cause instanceof Error ? cause.message : "Could not delete entry. Try again."); }
    finally { deleting.current=false;setBusy(false); }
  }
  return <Modal visible animationType={reducedMotion?"none":"slide"} onRequestClose={()=>{if(!busy)close()}}>
    <SafeAreaProvider><Screen title="Transaction details" header="detail" bottomInset>
      {mode==="edit" ?
        <CategoryLoader>{({categories},append)=><TransactionEditor owner={owner} categories={categories}
          posting={row.posting} transfer={row.transfer} accounts={accounts} onCategory={append}
          onBusy={setBusy} onSaved={()=>saved("Changes saved.")} onCancel={()=>setMode("view")} />}</CategoryLoader> :
        <Panel title={mode==="delete"?"Delete this entry?":row.title}>
          <Text style={{color:c.ink,fontSize:22}}>{formatINR(row.amount)}</Text>
          <Text style={{color:c.secondary}}>{row.kind} · {row.category}{"\n"}{row.account}{"\n"}{row.day} · {row.time.slice(0,8)} IST</Text>
          {note ? <Text style={{color:c.ink}}>{note}</Text>:null}
          {mode==="view" ? <View className="flex-row flex-wrap gap-2">
            <LedgerAction label="Edit" onPress={()=>setMode("edit")} /><LedgerAction label="Delete" onPress={()=>setMode("delete")} />
          </View> : <>
            <Text style={{color:c.secondary}}>This cannot be undone.</Text>
            <LedgerAction label={busy?"Deleting…":"Confirm delete"} tone="danger" disabled={busy} onPress={remove}/>
            <LedgerAction label="Keep entry" disabled={busy} onPress={()=>{setError("");setMode("view")}}/>
          </>}
          {error ? <Text accessibilityRole="alert" style={{color:c.expenseText}}>{error}</Text>:null}
        </Panel>}
      <LedgerAction label="Close details" onPress={close} disabled={busy}/>
    </Screen></SafeAreaProvider>
  </Modal>;
}
