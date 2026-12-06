import { useNavigation, usePreventRemove } from "expo-router";
import { useEffect, useState } from "react";
import { Screen, returnToLedger } from "@/components/screen";
import { CategoryLoader } from "@/components/category-loader";
import { TransactionEditor } from "@/components/transaction-editor";
import { useLedgerNotice } from "@/components/ledger-notice";
import { haptic } from "@/lib/haptics";

export default function AddTransaction() {
  const navigation = useNavigation();
  const show=useLedgerNotice();
  const [busy,setBusy]=useState(false),[saved,setSaved]=useState(false);
  usePreventRemove(busy,()=>{});
  useEffect(()=>{
    if(saved && !busy && navigation.isFocused()) {
      haptic("success");
      show("Entry saved.");
      returnToLedger();
    }
  },[saved,busy,navigation,show]);
  return <Screen title="Add transaction" header="close" closeDisabled={busy}>
    <CategoryLoader includeAccounts>{({ owner, categories, accounts }, append) =>
      <TransactionEditor quick owner={owner} categories={categories} accounts={accounts} onCategory={append} onCancel={returnToLedger}
        onBusy={setBusy} onSaved={() => setSaved(true)} />}</CategoryLoader>
  </Screen>;
}
