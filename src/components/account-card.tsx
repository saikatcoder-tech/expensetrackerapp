import { Text, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/icon";
import { useAppearance, usePalette } from "@/hooks/use-palette";
import { accountTypes, type AccountCardData } from "@/lib/accounts";
import { formatExactINR } from "@/lib/currency";
import { accountColours, font, layout } from "@/theme/tokens";

export const accountIcons = { bank:"Bank", cash:"Cash", digital:"Digital", wallet:"Wallet", credit:"Card", category:"Tag" };
export const defaultAccountIcons = { bank:"bank", cash:"cash", wallet:"digital", credit:"credit", other:"wallet", unassigned:"wallet" } as const;

function isAccountIcon(value: string): value is keyof typeof accountIcons {
  return Object.hasOwn(accountIcons,value);
}

export function AccountCard({ account, monthly = false, open }: { account: AccountCardData; monthly?: boolean; open?: () => void }) {
  const c = usePalette(), { scheme } = useAppearance();
  const swatch = accountColours.find(item => item.colour.toLowerCase() === account.colour.toLowerCase()) ?? accountColours[0];
  const icon = isAccountIcon(account.icon) ? account.icon : defaultAccountIcons[account.account_type];
  const style = { borderRadius:layout.cardRadius, padding:layout.inset, gap:14, backgroundColor:swatch[scheme] };
  const content = <>
    <View style={{flexDirection:"row",alignItems:"center",gap:10}}>
      <View style={{padding:10,borderRadius:14,backgroundColor:c.surface}}>
        <Icon name={icon} color={c.ink} size={19}/>
      </View>
      <View style={{flex:1,gap:2}}>
        <Text style={{color:c.ink,fontFamily:font.strong,fontSize:17}}>{account.name}</Text>
        <Text style={{color:c.secondary,fontSize:13}}>{account.custom_type ?? accountTypes[account.account_type]}{account.archived ? " · Archived" : ""}</Text>
      </View>
      {open && <Icon name="next" color={c.secondary} size={18}/>}
    </View>
    <View style={{gap:3}}>
      <Text style={{color:c.secondary}}>Current balance</Text>
      <Text style={{color:c.ink,fontFamily:font.display,fontSize:26}}>{account.balance === undefined ? "Not open yet" : formatExactINR(account.balance)}</Text>
    </View>
    {monthly && <AccountFlow income={account.income} expense={account.expense} monthly/>}
  </>;
  return open ? <TouchableOpacity style={style} accessibilityRole="button" accessibilityHint="Open account details"
    activeOpacity={0.8} onPress={open}>{content}</TouchableOpacity> : <View style={style}>{content}</View>;
}

export function AccountFlow({income,expense,monthly}: {income:string;expense:string;monthly?:boolean}) {
  const c = usePalette();
  return <View style={{flexDirection:"row",flexWrap:"wrap",gap:12,borderColor:c.line,borderTopWidth:1,paddingTop:12}}>
    <View style={{flexGrow:1,gap:3}}>
      <Text style={{color:c.secondary}}>{monthly ? "Monthly income" : "Income"}</Text>
      <Text style={{color:c.incomeText,fontFamily:font.strong}}>{formatExactINR(income)}</Text>
    </View>
    <View style={{flexGrow:1,gap:3}}>
      <Text style={{color:c.secondary}}>{monthly ? "Monthly expenses" : "Expenses"}</Text>
      <Text style={{color:c.expenseText,fontFamily:font.strong}}>{formatExactINR(expense)}</Text>
    </View>
  </View>;
}
