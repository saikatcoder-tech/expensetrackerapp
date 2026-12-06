import { useEffect, useRef, useState, type ReactNode } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { randomUUID } from "expo-crypto";
import { AuthButton } from "@/components/auth-button";
import { Field } from "@/components/field";
import { LedgerAction } from "@/components/ledger-action";
import { Panel } from "@/components/dashboard-panel";
import { Icon, type IconName } from "@/components/icon";
import { usePalette } from "@/hooks/use-palette";
import { ledgerTimestamp, parseAmount, transferAccounts, type LedgerEntry } from "@/lib/ledger-input";
import { addCategory, addQuickAccount, changeTransfer, createTransfer, saveEntry, unassignedAccount, type Category } from "@/lib/transactions";
import { askAssistant, type AssistantDraft } from "@/lib/assistant";
import { indiaStamp, type AccountLabel, type Posting, type Transfer } from "@/lib/dashboard-feed";
import { rupeeInput } from "@/lib/planning-math";
import { font } from "@/theme/tokens";

type Kind = LedgerEntry["kind"] | "transfer";
type Account = AccountLabel;
const accountTypes = ["cash", "bank", "wallet", "credit", "other"] as const;
const kindLabel = { expense: "Expense", income: "Income", transfer: "Transfer" };

function Choice({ label, icon, selected, onPress, disabled }: {
  label: string; icon?: IconName; selected?: boolean; onPress: () => void; disabled: boolean;
}) {
  const c = usePalette();
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled}
    onPress={onPress} activeOpacity={0.7} style={{ flexDirection:"row",alignItems:"center",gap:6,minHeight:44,paddingHorizontal:10,
      borderWidth:1,borderColor:selected?c.ink:c.line,borderRadius:12,backgroundColor:selected?c.tint:c.surface }}>
    {icon && <Icon name={icon} size={15} color={c.ink}/>}
    <Text style={{ color:c.ink,fontFamily:font.strong,flexShrink:1 }}>{label}</Text>
  </TouchableOpacity>;
}

function Picker({ label, selected, choices, disabled, select, children, expanded = false }: {
  label:string; selected:string; choices:{id:string;name:string}[]; disabled:boolean;
  select:(id:string)=>void; children?:ReactNode; expanded?:boolean;
}) {
  const c = usePalette();
  const [open,setOpen] = useState(expanded);
  const current = choices.find(item=>item.id===selected);
  return <View style={{gap:8}}>
    <Text style={{color:c.ink,fontFamily:font.strong}}>{label}</Text>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${label}: ${current?.name ?? "Choose"}`}
      accessibilityState={{expanded:open,disabled}} disabled={disabled} onPress={()=>setOpen(!open)}
      style={{minHeight:48,paddingHorizontal:12,borderRadius:12,borderWidth:1,borderColor:c.line,
        flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8}}>
      <Text style={{color:current?c.ink:c.secondary,flexShrink:1}}>{current?.name ?? `Choose ${label.toLowerCase()}`}</Text>
      <Icon name="next" size={16} color={c.secondary}/>
    </TouchableOpacity>
    {open && <>
      <View className="flex-row flex-wrap gap-2">{choices.map(item=><Choice key={item.id} label={item.name} selected={selected===item.id}
        icon={label==="Category"?"category":"wallet"} disabled={disabled} onPress={()=>{select(item.id);setOpen(false)}}/>)}</View>
      {children}
    </>}
  </View>;
}

export function TransactionEditor({ owner, categories, entry, posting, transfer, accounts, draft, onCategory, onSaved, onCancel, onBusy, quick = false }: {
  owner: string; categories: Category[]; entry?: LedgerEntry; draft?: AssistantDraft; onCategory: (category: Category) => void;
  onSaved: () => void; onCancel: () => void; onBusy?: (busy:boolean)=>void;
  posting?: Posting; transfer?: Transfer; accounts?: Account[]; quick?: boolean;
}) {
  const colors = usePalette();
  const initial = entry ?? posting;
  const editing = !!(initial || transfer);
  const [stamp] = useState(()=>indiaStamp(transfer?.transferred_at ?? new Date().toISOString()));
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

  return <Panel title={draft?"Review assistant draft":editing?"Edit entry":"New entry"}>
    {!transfer && <View className="flex-row flex-wrap gap-2">
      {(quick ? ["expense","income","transfer"] as const : ["expense","income"] as const).map(value=>
        <Choice key={value} label={kindLabel[value]} selected={value===kind}
          disabled={busy || (!!attemptKind && (value==="transfer")!==(attemptKind==="transfer"))}
          onPress={()=>{
            setKind(value);setError("");setNewName("");setAddingAccount(undefined);
            if (value==="transfer" && account===unassignedAccount) setAccount("");
          }}/>)}
    </View>}
    <Field label="Amount (INR)" prominent keyboardType="decimal-pad" placeholder="0.00" editable={!busy} value={amount} onChangeText={setAmount}/>
    {(quick || posting || !initial || transfer) && <Field label={kind==="transfer" || (!quick && !posting)?"Title (optional)":"Title"}
      maxLength={120} editable={!busy} value={title} onChangeText={setTitle}/>}
    {kind!=="transfer" && <Picker label="Category" selected={category} choices={categoryChoices} disabled={busy}
      select={id=>{setCategory(id);setNewName("")}} expanded={!!draft?.suggestedName}>
      <Field label="New category name" placeholder="e.g. Groceries" maxLength={60} editable={!busy} value={newName} onChangeText={setNewName}/>
      <LedgerAction label="Add category" disabled={busy} onPress={()=>submit("category")}/>
      {kind==="expense" && <LedgerAction label="Suggest category with AI" disabled={busy} onPress={()=>submit("suggest")}/>}
    </Picker>}
    {accounts && <Picker key={kind==="transfer"?"source":"account"} label={kind==="transfer"?"Source account":"Account"}
      selected={selectedAccount} choices={sourceOptions} disabled={busy} select={id=>{setAccount(id);if(id===destination)setDestination("")}}>
      {quick && <LedgerAction label="New account" disabled={busy} onPress={()=>setAddingAccount("source")}/>}
    </Picker>}
    {kind==="transfer" && <Picker label="Destination account" selected={destination}
      choices={realAccounts.filter(a=>a.id!==selectedAccount)} disabled={busy} select={setDestination}>
      {quick && <LedgerAction label="New destination account" disabled={busy} onPress={()=>setAddingAccount("destination")}/>}
    </Picker>}
    {addingAccount && <View className="gap-2">
      <Field label="Account name" maxLength={80} value={accountName} editable={!busy} onChangeText={setAccountName}/>
      <Text style={{color:colors.secondary}}>New accounts start at ₹0 and open on the entry date.</Text>
      <View className="flex-row flex-wrap gap-2">{accountTypes.map(type=><Choice key={type} label={type} disabled={busy}
        selected={type===accountType} onPress={()=>setAccountType(type)}/>)}</View>
      <LedgerAction label="Create account" disabled={busy} onPress={()=>submit("account")}/>
      <LedgerAction label="Cancel account setup" disabled={busy} onPress={()=>setAddingAccount(undefined)}/>
    </View>}
    <LedgerAction label={`Date & time · ${day} ${time.slice(0,5)} IST`} disabled={busy} selected={timing} onPress={()=>setTiming(!timing)}/>
    {timing && <><Field label="Date (YYYY-MM-DD)" maxLength={10} editable={!busy} value={day} onChangeText={setDay}/>
      {(posting || !initial) && <Field label="Time (24-hour IST)" maxLength={15} editable={!busy} value={time} onChangeText={setTime}/>}</>}
    <LedgerAction label={extra?"Hide description":"Description (optional)"} disabled={busy} selected={extra} onPress={()=>setExtra(!extra)}/>
    {extra && <Field label="Description" multiline maxLength={500} editable={!busy} value={description} onChangeText={setDescription}/>}
    {error ? <Text accessibilityRole="alert" style={{color:colors.expenseText}}>{error}</Text>:null}
    <AuthButton label={draft?"Confirm and save transaction":kind==="transfer"?"Save transfer":"Save transaction"} busy={busy} onPress={()=>submit("save")}/>
    <LedgerAction label="Cancel" disabled={busy} onPress={onCancel}/>
  </Panel>;
}
