import { useNavigation } from "expo-router";
import { Screen, returnToLedger } from "@/components/screen";
import { CategoryLoader } from "@/components/category-loader";
import { TransactionEditor } from "@/components/transaction-editor";

export default function AddTransaction() {
  const navigation = useNavigation();
  return <Screen title="Add transaction" header="close">
    <CategoryLoader>{({ owner, categories }, append) =>
      <TransactionEditor owner={owner} categories={categories} onCategory={append} onCancel={returnToLedger}
        onSaved={() => { if (navigation.isFocused()) returnToLedger(); }} />}</CategoryLoader>
  </Screen>;
}
