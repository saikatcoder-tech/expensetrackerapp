import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Screen } from "@/components/screen";
import { Panel } from "@/components/dashboard-panel";
import { Field } from "@/components/field";
import { LedgerAction } from "@/components/ledger-action";
import { TransactionEditor } from "@/components/transaction-editor";
import { usePalette } from "@/hooks/use-palette";
import { formatINR } from "@/lib/currency";
import { filterEntries, validDate, type LedgerEntry } from "@/lib/ledger-input";
import { deleteEntry, onTransactionChange, readLedger } from "@/lib/transactions";

export default function Activity() {
  const colors = usePalette();
  const [ledger, setLedger] = useState<Awaited<ReturnType<typeof readLedger>>>();
  const [editing, setEditing] = useState<LedgerEntry | "new" | null>(null);
  const [remove, setRemove] = useState<LedgerEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [limit, setLimit] = useState(30);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const load = useCallback(() => {
    active.current?.abort();
    const request = new AbortController();
    active.current = request;
    readLedger(request.signal).then(result => {
      if (!request.signal.aborted) {
        setLedger(result);
        setError("");
      }
    }).catch((cause: unknown) => {
      if (!request.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load transactions.");
    });
  }, []);
  useEffect(() => {
    load();
    const unsubscribe = onTransactionChange(load);
    return () => { unsubscribe(); active.current?.abort(); };
  }, [load]);

  function reload() {
    setError("");
    setLedger(undefined);
    load();
  }

  async function confirmDelete() {
    if (!ledger || !remove || deleting) return;
    setDeleting(true);
    setError("");
    try {
      await deleteEntry(ledger.owner, remove.id);
      setRemove(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this transaction.");
    } finally {
      setDeleting(false);
    }
  }
  const invalidRange = (from && !validDate(from)) || (to && !validDate(to)) || (from && to && from > to);
  const rows = ledger && !invalidRange ? filterEntries(ledger.entries, text, category, from, to) : [];
  const ink = { color: colors.ink };
  return (
    <Screen title="Activity">
      {error ? <Text accessibilityRole="alert" style={ink}>{error}</Text> : null}
      {error && ledger && !remove && !editing ? <LedgerAction label="Retry refresh" onPress={load} /> : null}
      {!ledger ? (error ? <LedgerAction label="Retry" onPress={reload} /> :
        <ActivityIndicator accessibilityLabel="Loading ledger" color={colors.accent} />) :
        editing ? <TransactionEditor owner={ledger.owner} categories={ledger.categories} entry={editing === "new" ? undefined : editing}
          onCategory={item => setLedger(current => current && { ...current, categories: [...current.categories, item] })}
          onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} /> :
        remove ? <Panel title="Delete transaction?">
          <Text style={ink}>{remove.note || remove.category.name} · {formatINR(remove.amount_paise)} · {remove.occurred_on}</Text>
          <Text style={{ color: colors.muted }}>This cannot be undone.</Text>
          <LedgerAction label={deleting ? "Deleting..." : "Confirm delete"} disabled={deleting} onPress={confirmDelete} />
          <LedgerAction label="Keep transaction" disabled={deleting} onPress={() => { setRemove(null); setError(""); }} />
        </Panel> : <>
          <LedgerAction label="+ Add transaction" onPress={() => setEditing("new")} />
          <Panel title="Find transactions">
            <Field label="Search" placeholder="Description, category or type" value={text} onChangeText={setText} />
            <View className="flex-row flex-wrap gap-2">
              <LedgerAction label="All categories" selected={!category} onPress={() => setCategory("")} />
              {ledger.categories.map(item => <LedgerAction key={item.id} label={item.name} selected={category === item.id}
                onPress={() => setCategory(item.id)} />)}
            </View>
            <Field label="From date" placeholder="YYYY-MM-DD" maxLength={10} value={from} onChangeText={setFrom} />
            <Field label="To date" placeholder="YYYY-MM-DD" maxLength={10} value={to} onChangeText={setTo} />
            {invalidRange ? <Text accessibilityRole="alert" style={ink}>Use valid YYYY-MM-DD dates, earliest first.</Text> : null}
            <LedgerAction label="Clear filters" onPress={() => { setText(""); setCategory(""); setFrom(""); setTo(""); setLimit(30); }} />
          </Panel>
          {!invalidRange && <Panel title={`Transactions (${rows.length})`}>
            {!rows.length && <Text style={{ color: colors.muted }}>{ledger.entries.length ? "No transactions match these filters." : "No transactions yet. Add your first entry above."}</Text>}
            {rows.slice(0, limit).map(row => <View key={row.id} className="gap-2 border-t pt-4" style={{ borderColor: colors.line }}>
              <Text className="text-xl font-bold" style={{ color: row.kind === "income" ? colors.incomeText : colors.expenseText }}>
                {row.kind === "income" ? "+" : "-"}{formatINR(row.amount_paise)}
              </Text>
              <Text className="font-semibold" style={ink}>{row.note || row.category.name}</Text>
              <Text style={{ color: colors.muted }}>{row.category.name} · {row.kind} · {row.occurred_on}</Text>
              <View className="flex-row flex-wrap gap-2">
                <LedgerAction label="Edit" onPress={() => setEditing(row)} />
                <LedgerAction label="Delete" onPress={() => setRemove(row)} />
              </View>
            </View>)}
            {rows.length > limit && <LedgerAction label="Show more" onPress={() => setLimit(n => n + 30)} />}
          </Panel>}
        </>}
    </Screen>
  );
}
