import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Icon, type IconName } from "@/components/icon";
import { Field } from "@/components/field";
import { LedgerAction } from "@/components/ledger-action";
import { usePalette } from "@/hooks/use-palette";
import { shiftMonth } from "@/lib/planning-math";
import { font } from "@/theme/tokens";

export function ToolButton({ label, icon, press, selected }: { label: string; icon: IconName; press: () => void; selected?: boolean }) {
  const c = usePalette();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected}} onPress={press}
    style={{ alignItems:"center",justifyContent:"center",width:44,height:48,borderRadius:12,backgroundColor:selected ? c.tint : "transparent" }}>
    <Icon name={icon} size={20} color={c.ink} /></Pressable>;
}

const months = Array.from({length:12},(_,i)=>new Intl.DateTimeFormat("en-IN",{month:"short",timeZone:"UTC"}).format(new Date(Date.UTC(2020,i))));
export function MonthSelector({ month, change }: {month:string; change:(value:string)=>void}) {
  const c=usePalette();
  const [open,setOpen]=useState(false), [year,setYear]=useState(month.slice(0,4));
  const valid=/^[1-9]\d{3}$/.test(year) && Number(year)<9999;
  function move(offset:number) {
    const next=shiftMonth(month,offset);
    if (next>="1000-01-01" && next<"9999-01-01") change(next);
  }
  return <View className="gap-2">
    <View className="flex-row items-center justify-between rounded-2xl" style={{ backgroundColor:c.surface }}>
      <ToolButton label="Previous month" icon="previous" press={()=>move(-1)} />
      <Pressable accessibilityRole="button" accessibilityLabel="Choose month and year" accessibilityState={{expanded:open}}
        onPress={()=>{setYear(month.slice(0,4));setOpen(!open)}} className="min-h-12 flex-1 items-center justify-center">
        <Text style={{color:c.ink,fontFamily:font.strong}}>{new Intl.DateTimeFormat("en-IN",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(month))}</Text>
      </Pressable><ToolButton label="Next month" icon="next" press={()=>move(1)} />
    </View>
    {open && <View className="gap-3 rounded-2xl p-3" style={{backgroundColor:c.surface}}>
      <Field label="Year" keyboardType="number-pad" maxLength={4} selectTextOnFocus value={year} onChangeText={setYear} />
      {!valid && <Text style={{color:c.expenseText}}>Enter a year from 1000 to 9998.</Text>}
      <View className="flex-row flex-wrap gap-2">{months.map((label,i)=>{
        const value=`${year}-${String(i+1).padStart(2,"0")}-01`;
        return <LedgerAction key={label} label={label} disabled={!valid} selected={value===month} onPress={()=>{setOpen(false);change(value)}} />;
      })}</View>
    </View>}
  </View>;
}
