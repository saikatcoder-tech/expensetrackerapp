import { useState } from "react";
import { Text, View } from "react-native";
import { type IconName, Icon } from "@/components/icon";
import { Field } from "@/components/field";
import { GlassSurface } from "@/components/glass";
import { IconButton } from "@/components/icon-button";
import { LedgerAction } from "@/components/ledger-action";
import { PressableScale } from "@/components/pressable-scale";
import { usePalette } from "@/hooks/use-palette";
import { shiftMonth } from "@/lib/planning-math";
import { font } from "@/theme/tokens";

export function ToolButton({ label, icon, press, selected }: { label: string; icon: IconName; press: () => void; selected?: boolean }) {
  return <IconButton icon={icon} label={label} onPress={press} selected={selected} size={42} quiet />;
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
  return <View style={{gap:10}}>
    <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8}}>
      <IconButton icon="previous" label="Previous month" onPress={()=>move(-1)} size={40} />
      <PressableScale accessibilityRole="button" accessibilityLabel="Choose month and year" accessibilityState={{expanded:open}} feel="select" scaleTo={0.97}
        onPress={()=>{setYear(month.slice(0,4));setOpen(!open)}} style={{flex:1}}
        innerStyle={{minHeight:44,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6}}>
        <Text style={{color:c.ink,fontFamily:font.strong,fontSize:17,letterSpacing:-0.3}}>{new Intl.DateTimeFormat("en-IN",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(month))}</Text>
        <Icon name="expand" size={16} color={c.secondary} />
      </PressableScale>
      <IconButton icon="next" label="Next month" onPress={()=>move(1)} size={40} />
    </View>
    {open && <GlassSurface style={{gap:12,padding:14}}>
      <Field label="Year" keyboardType="number-pad" maxLength={4} selectTextOnFocus value={year} onChangeText={setYear} />
      {!valid && <Text style={{color:c.expenseText}}>Enter a year from 1000 to 9998.</Text>}
      <View className="flex-row flex-wrap gap-2">{months.map((label,i)=>{
        const value=`${year}-${String(i+1).padStart(2,"0")}-01`;
        return <LedgerAction key={label} label={label} disabled={!valid} selected={value===month} onPress={()=>{setOpen(false);change(value)}} />;
      })}</View>
    </GlassSurface>}
  </View>;
}
