import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from "react";
import { Text } from "react-native";
import { usePalette } from "@/hooks/use-palette";

const Notice = createContext({ message: "", show: (_message: string) => {} });
export function LedgerNoticeProvider({ children }: PropsWithChildren) {
  const [notice,setNotice] = useState<{ message:string }>();
  const show=useCallback((message:string)=>setNotice({message}),[]);
  useEffect(()=>{
    if (!notice) return;
    const timer=setTimeout(()=>setNotice(undefined),4500);
    return ()=>clearTimeout(timer);
  },[notice]);
  return <Notice.Provider value={{message:notice?.message ?? "",show}}>{children}</Notice.Provider>;
}
export function useLedgerNotice() { return useContext(Notice).show; }
export function LedgerNotice() {
  const {message}=useContext(Notice);
  const c=usePalette();
  return message ? <Text accessibilityLiveRegion="polite" style={{padding:10,borderRadius:12,color:c.incomeText,backgroundColor:c.incomeWash}}>
    {message}</Text> : null;
}
