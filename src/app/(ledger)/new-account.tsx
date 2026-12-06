import { useEffect, useState } from "react";
import { router, useNavigation, usePreventRemove } from "expo-router";
import { AccountEditor } from "@/components/account-editor";
import { Screen } from "@/components/screen";
import { useLedgerNotice } from "@/components/ledger-notice";

function close() {
  if (router.canGoBack()) router.back();
  else router.replace("/accounts");
}

export default function NewAccount() {
  const navigation = useNavigation(), show = useLedgerNotice();
  const [busy,setBusy] = useState(false), [saved,setSaved] = useState(false);
  usePreventRemove(busy);
  useEffect(()=>{
    if (saved && !busy && navigation.isFocused()) {
      show("Account created.");
      close();
    }
  },[busy,navigation,saved,show]);
  return <Screen title="New account" header="close" closeDisabled={busy} onBack={close}>
    <AccountEditor cancel={close} saved={()=>setSaved(true)} onBusy={setBusy}/>
  </Screen>;
}
