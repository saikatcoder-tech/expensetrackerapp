import { useState } from "react";
import { Text } from "react-native";
import { Screen } from "@/components/screen";
import { CategoryLoader } from "@/components/category-loader";
import { Panel } from "@/components/dashboard-panel";
import { Field } from "@/components/field";
import { AuthButton } from "@/components/auth-button";
import { addCategory, type Category } from "@/lib/transactions";
import { usePalette } from "@/hooks/use-palette";

function CategoryList({ owner, categories, append }: { owner: string; categories: Category[]; append: (item: Category) => void }) {
  const colors = usePalette();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function add() {
    if (busy) return;
    const value = name.trim();
    if (!value) return setError("Enter a category name.");
    if (categories.some(item => item.name.toLowerCase() === value.toLowerCase())) return setError("This category already exists.");
    setBusy(true); setError("");
    try { append(await addCategory(owner, value)); setName(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not add category."); }
    finally { setBusy(false); }
  }
  return <Panel title="Ledger categories">
    {categories.length ? categories.map(item => <Text key={item.id} style={{ color: colors.ink }}>{item.name}</Text>) :
      <Text style={{ color: colors.secondary }}>No categories yet.</Text>}
    <Field label="New category name" maxLength={60} editable={!busy} value={name} onChangeText={setName} />
    {error ? <Text accessibilityRole="alert" style={{ color: colors.expenseText }}>{error}</Text> : null}
    <AuthButton label="Add category" busy={busy} onPress={add} />
  </Panel>;
}
export default function Categories() {
  return <Screen title="Categories" header="back"><CategoryLoader>{(data, append) =>
    <CategoryList {...data} append={append} />}</CategoryLoader></Screen>;
}
