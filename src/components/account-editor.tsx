import { useRef, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { AuthButton } from "@/components/auth-button";
import { Field } from "@/components/field";
import { LedgerAction } from "@/components/ledger-action";
import { Panel } from "@/components/dashboard-panel";
import { accountIcons, defaultAccountIcons } from "@/components/account-card";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { accountTypes, saveAccount, type FinancialAccount } from "@/lib/accounts";
import { parseOpeningBalance } from "@/lib/account-summary";
import { indiaStamp } from "@/lib/dashboard-feed";
import { validDate } from "@/lib/ledger-input";
import { rupeeInput } from "@/lib/planning-math";
import { getOwner } from "@/lib/transactions";
import { accountColours, font } from "@/theme/tokens";
import { Icon } from "@/components/icon";

const editableTypes = ["bank","cash","wallet","credit","other"] as const;
const colourByType = { bank:0,cash:1,wallet:2,credit:3,other:4 };

export function AccountEditor({ account, cancel, saved, onBusy }: {
  account?: FinancialAccount; cancel:()=>void; saved:()=>void; onBusy:(busy:boolean)=>void;
}) {
  const c = usePalette(), { scheme } = useAppearance();
  const [name,setName] = useState(account?.name ?? ""), [custom,setCustom] = useState(account?.custom_type ?? "");
  const [type,setType] = useState(account?.account_type ?? "bank");
  const [icon,setIcon] = useState(account?.icon ?? "bank");
  const [colour,setColour] = useState(account?.colour ?? accountColours[0].colour);
  const [colourChosen,chooseColour] = useState(!!account);
  const balance = account?.opening_balance_paise ?? 0;
  const [amount,setAmount] = useState(rupeeInput(Math.abs(balance))), [negative,setNegative] = useState(balance < 0);
  const [day,setDay] = useState(() => indiaStamp(new Date().toISOString()).day);
  const [error,setError] = useState(""), [busy,setBusy] = useState(false);
  const writing = useRef(false), id = useRef<string>(undefined);

  async function submit() {
    if (writing.current) return;
    writing.current = true;
    setBusy(true); onBusy(true); setError("");
    let didSave = false;
    try {
      if (!name.trim()) throw new Error("Enter an account name.");
      if (type === "other" && !custom.trim()) throw new Error("Enter a name for the custom account type.");
      if (!account && !validDate(day)) throw new Error("Enter an opening date in YYYY-MM-DD format.");
      const value = parseOpeningBalance(`${negative ? "-" : ""}${amount.trim()}`);
      const owner = await getOwner();
      id.current ??= account?.id ?? randomUUID();
      await saveAccount(owner,id.current,{
        name:name.trim(), account_type:type, custom_type:type === "other" ? custom.trim() : null,
        icon, colour, opening_balance_paise:value,
      },account ? undefined : day);
      didSave = true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the account.");
    } finally {
      writing.current = false;
      setBusy(false); onBusy(false);
    }
    if (didSave) saved();
  }

  return <Panel title={account ? "Edit account" : "Account details"}>
    <Field label="Name" value={name} onChangeText={setName} maxLength={80} editable={!busy}/>
    <Text style={{color:c.ink}}>Account type</Text>
    <View className="flex-row flex-wrap gap-2">{editableTypes.map(value => <LedgerAction key={value}
      label={accountTypes[value]} disabled={busy} selected={type===value} onPress={()=>{
        if (icon === defaultAccountIcons[type]) setIcon(defaultAccountIcons[value]);
        if (!colourChosen) setColour(accountColours[colourByType[value]].colour);
        setType(value);
      }}/>)}</View>
    {type === "other" && <Field label="Custom type name" value={custom} onChangeText={setCustom} maxLength={40} editable={!busy}/>}
    <Field label="Opening balance (INR)" value={amount} keyboardType="decimal-pad" editable={!busy} onChangeText={value=>{
      if (value.startsWith("-")) { setNegative(true); setAmount(value.slice(1)); }
      else setAmount(value);
    }}/>
    <View className="flex-row flex-wrap gap-2">
      <LedgerAction label="Positive / zero" selected={!negative} disabled={busy} onPress={()=>setNegative(false)}/>
      <LedgerAction label="Negative balance" selected={negative} disabled={busy} onPress={()=>setNegative(true)}/>
    </View>
    {account ? <Text style={{color:c.secondary}}>Changing the opening balance recalculates current and historical balances. Transactions are not changed.</Text>
      : <Field label="Opening date (YYYY-MM-DD)" value={day} onChangeText={setDay} maxLength={10} editable={!busy}/>}
    <Text style={{color:c.ink}}>Icon</Text>
    <View className="flex-row flex-wrap gap-2">
      {(Object.keys(accountIcons) as (keyof typeof accountIcons)[]).map(value=>
        <TouchableOpacity key={value} accessibilityRole="button" accessibilityState={{selected:icon===value,disabled:busy}}
          disabled={busy} onPress={()=>setIcon(value)}
          style={{flexDirection:"row",alignItems:"center",gap:6,minHeight:44,paddingHorizontal:10,borderRadius:12,borderWidth:1,
            borderColor:icon===value?c.ink:c.line,backgroundColor:icon===value?c.tint:c.surface}}>
          <Icon name={value} color={c.ink} size={16}/><Text style={{color:c.ink,fontFamily:font.strong}}>{accountIcons[value]}</Text>
        </TouchableOpacity>)}
    </View>
    <Text style={{color:c.ink}}>Card colour</Text>
    <View className="flex-row flex-wrap gap-2">{accountColours.map(item=>{
      const selected = colour.toLowerCase()===item.colour.toLowerCase();
      return <TouchableOpacity key={item.colour} accessibilityRole="button" accessibilityState={{selected,disabled:busy}}
        disabled={busy} onPress={()=>{setColour(item.colour);chooseColour(true);}}
        style={{minHeight:44,paddingHorizontal:12,justifyContent:"center",borderRadius:12,borderWidth:selected?2:1,
          borderColor:selected?c.ink:c.line,backgroundColor:item[scheme]}}>
        <Text style={{color:c.ink,fontFamily:font.strong}}>{item.name}</Text>
      </TouchableOpacity>;
    })}</View>
    {error ? <Text accessibilityRole="alert" style={{color:c.expenseText}}>{error}</Text> : null}
    <AuthButton label="Save account" busy={busy} onPress={submit}/>
    <LedgerAction label="Cancel" disabled={busy} onPress={cancel}/>
  </Panel>;
}
