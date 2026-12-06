import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Screen } from "@/components/screen";
import { Panel } from "@/components/dashboard-panel";
import { Field } from "@/components/field";
import { LedgerAction } from "@/components/ledger-action";
import { TransactionEditor } from "@/components/transaction-editor";
import { usePalette } from "@/hooks/use-palette";
import { formatExactINR, formatINR } from "@/lib/currency";
import { filterEntries, validDate, type LedgerEntry } from "@/lib/ledger-input";
import type { Posting } from "@/lib/dashboard-feed";
import { useLedgerNotice } from "@/components/ledger-notice";
import { deleteEntry, onTransactionChange, readLedger } from "@/lib/transactions";
import { useFocusEffect } from "expo-router";
import { summarize, localDay } from "@/lib/dashboard";

export default function Accounts() {
  const colors = usePalette();
  const [ledger, setLedger] = useState<Awaited<ReturnType<typeof readLedger>>>();
  const show = useLedgerNotice();
  const [editing, setEditing] = useState<Posting | null>(null);
  const [filters, setFilters] = useState(false);
  const [remove, setRemove] = useState<LedgerEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [limit, setLimit] = useState(30);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [lastSync, setLastSync] = useState<Date>();
  const active = useRef<AbortController | null>(null);
  const load = useCallback(() => {
    active.current?.abort();
    const request = new AbortController();
    active.current = request;
    setRefreshing(true);
    setError("");
    readLedger(request.signal).then(result => {
      if (!request.signal.aborted) {
        setLedger(result);
        setLastSync(new Date());
        setError("");
      }
    }).catch((cause: unknown) => {
      if (!request.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load transactions.");
    }).finally(() => { if (!request.signal.aborted) setRefreshing(false); });
  }, []);
  useFocusEffect(useCallback(() => {
    load();
    const unsubscribe = onTransactionChange(load);
    return () => { unsubscribe(); active.current?.abort(); };
  }, [load]));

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
      show("Entry deleted.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this transaction.");
    } finally {
      setDeleting(false);
    }
  }
  const invalidRange = (from && !validDate(from)) || (to && !validDate(to)) || (from && to && from > to);
  const rows = ledger && !invalidRange ? filterEntries(ledger.entries, text, category, from, to) : [];
  const ink = { color: colors.ink };
  const today = localDay(new Date());
  const balance = useMemo(() => {
    if (!ledger) return;
    try { return { value: formatINR(summarize(ledger.entries, today).balance) }; }
    catch (cause) { return { error: cause instanceof Error ? cause.message : "Cannot calculate the ledger balance." }; }
  }, [ledger, today]);
  return (
    <Screen title="Accounts" header="accounts">
      {error ? <Text accessibilityRole="alert" style={ink}>{error}</Text> : null}
      {error && ledger && !remove && !editing ? <LedgerAction label="Retry refresh" onPress={load} /> : null}
      {!ledger ? (error ? <LedgerAction label="Retry" onPress={reload} /> :
        <ActivityIndicator accessibilityLabel="Loading ledger" color={colors.accent} />) :
        editing ? <TransactionEditor owner={ledger.owner} categories={ledger.categories} posting={editing} accounts={ledger.accounts}
          onCategory={item => setLedger(current => current && { ...current, categories: [...current.categories, item] })}
          onSaved={() => { setEditing(null); show("Changes saved."); }} onCancel={() => setEditing(null)} /> :
        remove ? <Panel title="Delete transaction?">
          <Text style={ink}>{remove.note || remove.category.name} · {formatINR(remove.amount_paise)} · {remove.occurred_on}</Text>
          <Text style={{ color: colors.muted }}>This cannot be undone.</Text>
          <LedgerAction label={deleting ? "Deleting..." : "Confirm delete"} disabled={deleting} onPress={confirmDelete} />
          <LedgerAction label="Keep transaction" disabled={deleting} onPress={() => { setRemove(null); setError(""); }} />
        </Panel> : <>
          <Panel title="Cloud accounts">
            <Text accessibilityLiveRegion="polite" style={{ color: colors.secondary }}>{refreshing ? "Refreshing from Supabase..." :
              `${error ? "Refresh failed. Showing data from" : "Last refreshed"} ${lastSync?.toLocaleTimeString()}`}</Text>
            {ledger.accounts.map(account => <View key={account.id} className="gap-1 border-t pt-3" style={{ borderColor: colors.line }}>
              <Text className="font-semibold" style={ink}>{account.name}{account.archived ? " (archived)" : ""}</Text>
              <Text style={{ color: colors.secondary }}>{account.account_type} · {account.balance === undefined ? "No balance at this time" : formatExactINR(account.balance)}</Text>
            </View>)}
            {!ledger.accounts.length && <Text style={{ color: colors.secondary }}>No accounts saved to this ledger yet.</Text>}
            <LedgerAction label="Refresh cloud data" disabled={refreshing} onPress={load} />
          </Panel>
          <Panel title="Personal ledger">
            {balance?.error ? <Text accessibilityRole="alert" style={ink}>{balance.error}</Text> :
              <Text className="text-2xl font-bold" style={ink}>{balance?.value}</Text>}
            <Text style={{ color: colors.secondary }}>Recorded income less expenses through today. Not a linked bank balance.</Text>
          </Panel>
          <LedgerAction label={filters ? "Hide filters" : "Search and filter"} selected={filters} onPress={() => setFilters(!filters)} />
          {filters && <Panel title="Find transactions">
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
          </Panel>}
          {!invalidRange && <Panel title={`Transactions (${rows.length})`}>
            {!rows.length && <Text style={{ color: colors.muted }}>{ledger.entries.length ? "No transactions match these filters." : "No transactions yet. Tap the plus button to add your first entry."}</Text>}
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
