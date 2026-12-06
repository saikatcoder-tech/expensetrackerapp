import { useEffect, useRef, useState, type ReactElement } from "react";
import { Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { randomUUID } from "expo-crypto";
import { AuthButton } from "@/components/auth-button";
import { AmountEntry, Choice, GroupedRows, GroupInput, Picker, Segmented, TextButton, type EntryKind } from "@/components/editor-parts";
import { Field } from "@/components/field";
import { GlassSurface } from "@/components/glass";
import { LedgerAction } from "@/components/ledger-action";
import { usePalette } from "@/hooks/use-palette";
import { ledgerTimestamp, parseAmount, transferAccounts, type LedgerEntry } from "@/lib/ledger-input";
import { addCategory, addQuickAccount, changeTransfer, createTransfer, saveEntry, unassignedAccount, type Category } from "@/lib/transactions";
import { askAssistant, type AssistantDraft } from "@/lib/assistant";
import { indiaStamp, type AccountLabel, type Posting, type Transfer } from "@/lib/dashboard-feed";
import { rupeeInput } from "@/lib/planning-math";
import { font } from "@/theme/tokens";

type Kind = EntryKind;
type Account = AccountLabel;
const accountTypes = ["cash", "bank", "wallet", "credit", "other"] as const;

export function TransactionEditor({ owner, categories, entry, posting, transfer, accounts, draft, onCategory, onSaved, onCancel, onBusy, quick = false }: {
  owner: string; categories: Category[]; entry?: LedgerEntry; draft?: AssistantDraft; onCategory: (category: Category) => void;
  onSaved: () => void; onCancel: () => void; onBusy?: (busy:boolean)=>void;
  posting?: Posting; transfer?: Transfer; accounts?: Account[]; quick?: boolean;
}) {
  const colors = usePalette();
  const initial = entry ?? posting;
  const editing = !!(initial || transfer);
  const [stamp] = useState(()=>indiaStamp(transfer?.transferred_at ?? new Date().toISOString()));
  const [today] = useState(()=>indiaStamp(new Date().toISOString()).day);
  const key = `ledger:recent-account:${owner}`;
  const originalAmount = (initial ?? transfer)?.amount_paise;
  const [amount,setAmount] = useState(originalAmount !== undefined ? rupeeInput(originalAmount) : draft?.amount ?? "");
  const [kind,setKind] = useState<Kind>(transfer ? "transfer" : initial?.kind ?? draft?.kind ?? "expense");
  const [description,setDescription] = useState((transfer ?? initial)?.note ?? draft?.note ?? "");
  const [category,setCategory] = useState(initial?.category_id ?? draft?.categoryId ?? "");
  const [newName,setNewName] = useState(draft?.suggestedName ?? "");
  const [day,setDay] = useState(initial?.occurred_on ?? draft?.day ?? stamp.day);
  const [time,setTime] = useState(posting?.occurred_time ?? (transfer ? stamp.time : stamp.time.slice(0,8)));
  const [title,setTitle] = useState(transfer?.title ?? posting?.title ?? "");
  const [account,setAccount] = useState(posting?.account_id ?? transfer?.source_account_id ?? "");
  const [destination,setDestination] = useState(transfer?.destination_account_id ?? "");
  const [extra,setExtra] = useState(false), [timing,setTiming] = useState(false);
  const [addingAccount,setAddingAccount] = useState<"source" | "destination">();
  const [accountName,setAccountName] = useState("");
  const [accountType,setAccountType] = useState<typeof accountTypes[number]>("other");
  const [created,setCreated] = useState<Account[]>([]);
  const [remembered,setRemembered] = useState("");
  const [error,setError] = useState(""), [busy,setBusy] = useState(false);
  const [attemptKind,setAttemptKind] = useState<Kind>();
  const inFlight = useRef(false);
  const createId = useRef<string>(undefined);

  useEffect(()=>{
    if (!quick) return;
    let active = true;
    AsyncStorage.getItem(key).then(id=>{ if(active && id) setRemembered(id); })
      .catch(()=>console.warn("Could not load the recent account preference."));
    return ()=>{active=false};
  },[key,quick]);

  const allAccounts = [...(accounts ?? []),...created];
  const activeAccounts = allAccounts.filter(a=>!a.archived && (!a.opened_on || a.opened_on==="-infinity" || a.opened_on<=day));
  const realAccounts = activeAccounts.filter(a=>a.id!==unassignedAccount);
  const sourceOptions = kind==="transfer" ? realAccounts : [...activeAccounts,
    ...(!allAccounts.some(a=>a.id===unassignedAccount) ? [{id:unassignedAccount,name:"Unassigned",archived:false}] : [])];
  const retainedAccount = allAccounts.find(a=>a.id===account && a.id===posting?.account_id && day===posting.occurred_on);
  if (retainedAccount && !sourceOptions.some(a=>a.id===retainedAccount.id)) sourceOptions.push(retainedAccount);
  const selectedAccount = account || (!editing && quick ? (sourceOptions.find(a=>a.id===remembered)?.id ??
    (realAccounts.length===1 ? realAccounts[0].id : realAccounts.length===0 && kind!=="transfer" ? unassignedAccount : "")) : "");
  const categoryChoices = categories.filter(item=>!item.kind || item.kind==="both" || item.kind===kind);

  async function submit(action: "category" | "save" | "suggest" | "account") {
    if (inFlight.current) return;
    inFlight.current=true; setBusy(true); onBusy?.(true); setError("");
    try {
      if (action==="account") {
        const name=accountName.trim();
        if (!name) throw new Error("Enter an account name.");
        ledgerTimestamp(day,time);
        const item=await addQuickAccount(owner,name,accountType,day);
        setCreated(prev=>[...prev,item]);
        if (addingAccount==="destination") setDestination(item.id); else setAccount(item.id);
        setAddingAccount(undefined); setAccountName("");
        return;
      }
      if (action==="suggest") {
        const hint=description.trim() || title.trim();
        if (!hint) throw new Error("Enter a title or description first.");
        const response=await askAssistant("categorize",hint,`${stamp.day.slice(0,7)}-01`);
        if (!response.draft) throw new Error("No category suggestion returned.");
        setCategory(response.draft.categoryId);setNewName(response.draft.suggestedName);
        return;
      }
      if (action==="category") {
        const name=newName.trim();
        if (!name) throw new Error("Enter a category name first.");
        const existing=categories.find(item=>item.name.toLowerCase()===name.toLowerCase());
        if (existing && !categoryChoices.includes(existing)) throw new Error("That category is for a different transaction type.");
        const item=existing ?? await addCategory(owner,name);
        if (!existing) onCategory(item);
        setCategory(item.id);setNewName("");
        return;
      }
      const amount_paise=parseAmount(amount), note=description.trim() || null;
      const transferred_at=ledgerTimestamp(day,time);
      if (kind==="transfer") {
        const endpoints=transferAccounts(selectedAccount,destination);
        if (![selectedAccount,destination].every(id=>realAccounts.some(a=>a.id===id))) throw new Error("Choose two active accounts available on this date.");
        const input={...endpoints,amount_paise,transferred_at,title:title.trim() || null,note};
        if (transfer) await changeTransfer(owner,transfer.id,input);
        else {
          createId.current ??= randomUUID(); setAttemptKind(kind);
          await createTransfer(owner,createId.current,input);
        }
      } else {
        if (!categoryChoices.some(item=>item.id===category) || newName.trim()) throw new Error("Choose a matching category, or finish adding the new one.");
        if ((quick || posting) && !title.trim()) throw new Error("Enter a transaction title.");
        if (accounts && !sourceOptions.some(a=>a.id===selectedAccount)) throw new Error("Choose an account available on this date.");
        if (!editing) { createId.current ??= randomUUID(); setAttemptKind(kind); }
        await saveEntry(owner,{ amount_paise,kind,note,category_id:category,occurred_on:day,
          ...(posting || !initial ? {occurred_time:time} : {}), ...(title.trim() ? {title:title.trim()} : {}),
          ...(selectedAccount ? {account_id:selectedAccount} : {}) },initial?.id,createId.current);
      }
      if (quick && selectedAccount) {
        AsyncStorage.setItem(key,selectedAccount).catch(()=>console.warn("Could not remember the selected account."));
      }
      onSaved();
    } catch(cause) { setError(cause instanceof Error ? cause.message : "Unable to save. Please try again."); }
    finally { inFlight.current=false;setBusy(false);onBusy?.(false); }
  }

  const titleLabel = kind==="transfer" || (!quick && !posting) ? "Title (optional)" : "Title";
  const rows: ReactElement[] = [];
  if (quick || posting || !initial || transfer) rows.push(<GroupInput key="title" label={titleLabel} maxLength={120} editable={!busy}
    autoCapitalize="sentences" value={title} onChangeText={setTitle}/>);
  if (kind!=="transfer") rows.push(<Picker key="category" label="Category" icon="category" selected={category} choices={categoryChoices} disabled={busy}
    select={id=>{setCategory(id);setNewName("")}} expanded={!!draft?.suggestedName}>
    <Field label="New category name" compact placeholder="New category, e.g. Groceries" maxLength={60} editable={!busy} value={newName} onChangeText={setNewName}/>
    <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
      <LedgerAction label="Add category" icon="plus" disabled={busy} onPress={()=>submit("category")}/>
      {kind==="expense" && <LedgerAction label="Suggest with AI" icon="assistant" disabled={busy} onPress={()=>submit("suggest")}/>}
    </View>
  </Picker>);
  if (accounts) rows.push(<Picker key={kind==="transfer"?"source":"account"} label={kind==="transfer"?"Source account":"Account"} icon="wallet"
    selected={selectedAccount} choices={sourceOptions} disabled={busy} select={id=>{setAccount(id);if(id===destination)setDestination("")}}>
    {quick && <View style={{flexDirection:"row"}}><LedgerAction label="New account" icon="plus" disabled={busy} onPress={()=>setAddingAccount("source")}/></View>}
  </Picker>);
  if (kind==="transfer") rows.push(<Picker key="destination" label="Destination account" icon="wallet" selected={destination}
    choices={realAccounts.filter(a=>a.id!==selectedAccount)} disabled={busy} select={setDestination}>
    {quick && <View style={{flexDirection:"row"}}><LedgerAction label="New destination account" icon="plus" disabled={busy} onPress={()=>setAddingAccount("destination")}/></View>}
  </Picker>);

  return <View style={{gap:18}}>
    {(draft || editing) && <Text accessibilityRole="header" style={{textAlign:"center",color:colors.secondary,fontFamily:font.strong,fontSize:14}}>
      {draft?"Review assistant draft":"Edit entry"}</Text>}
    {!transfer && <Segmented options={quick ? ["expense","income","transfer"] : ["expense","income"]} value={kind}
      isDisabled={value=>busy || (!!attemptKind && (value==="transfer")!==(attemptKind==="transfer"))}
      onChange={value=>{
        setKind(value);setError("");setNewName("");setAddingAccount(undefined);
        if (value==="transfer" && account===unassignedAccount) setAccount("");
      }}/>}
    <AmountEntry kind={kind} autoFocus={quick && !editing} editable={!busy} value={amount} onChangeText={setAmount}/>
    {rows.length>0 && <GlassSurface radius={24}><GroupedRows rows={rows}/></GlassSurface>}
    {addingAccount && <GlassSurface radius={22} style={{padding:16,gap:12}}>
      <Field label="Account name" compact placeholder="Account name" maxLength={80} value={accountName} editable={!busy} onChangeText={setAccountName}/>
      <Text style={{color:colors.secondary,fontSize:13}}>New accounts start at ₹0 and open on the entry date.</Text>
      <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>{accountTypes.map(type=><Choice key={type} label={type} disabled={busy}
        selected={type===accountType} onPress={()=>setAccountType(type)}/>)}</View>
      <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
        <LedgerAction label="Create account" icon="plus" disabled={busy} onPress={()=>submit("account")}/>
        <LedgerAction label="Cancel account setup" disabled={busy} onPress={()=>setAddingAccount(undefined)}/>
      </View>
    </GlassSurface>}
    <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
      <LedgerAction label={`${day===today?"Today":day} · ${time.slice(0,5)}`} icon="calendar" disabled={busy} selected={timing} onPress={()=>setTiming(!timing)}/>
      <LedgerAction label={extra?"Hide description":"Add description"} icon="note" disabled={busy} selected={extra} onPress={()=>setExtra(!extra)}/>
    </View>
    {timing && <GlassSurface radius={22} style={{padding:16,gap:12}}>
      <Field label="Date (YYYY-MM-DD)" maxLength={10} editable={!busy} value={day} onChangeText={setDay}/>
      {(posting || !initial) && <Field label="Time (24-hour IST)" maxLength={15} editable={!busy} value={time} onChangeText={setTime}/>}
    </GlassSurface>}
    {extra && <Field label="Description" compact multiline maxLength={500} editable={!busy} value={description} onChangeText={setDescription}/>}
    {error ? <View style={{padding:12,borderRadius:14,backgroundColor:colors.expenseWash}}>
      <Text accessibilityRole="alert" style={{color:colors.expenseText}}>{error}</Text></View>:null}
    <AuthButton label={draft?"Confirm and save transaction":kind==="transfer"?"Save transfer":"Save transaction"} busy={busy} onPress={()=>submit("save")}/>
    <TextButton label="Cancel" disabled={busy} onPress={onCancel}/>
  </View>;
}
