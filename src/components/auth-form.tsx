import { useState } from "react";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Field } from "@/components/field";
import { AuthButton } from "@/components/auth-button";
import { Screen } from "@/components/screen";
import { usePalette } from "@/hooks/use-palette";
import { getSupabase } from "@/lib/supabase";
import { layout } from "@/theme/tokens";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const registering = mode === "register";
  const colors = usePalette();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    setError("");
    setNotice("");
    const credentials = { email: email.trim(), password };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(credentials.email)) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password.");
    if (registering && password.length < 8) return setError("Use at least 8 characters for your password.");
    if (registering && password !== confirmation) return setError("Your passwords do not match.");

    setBusy(true);
    try {
      const { auth } = getSupabase();
      const result = registering ? await auth.signUp(credentials) : await auth.signInWithPassword(credentials);
      if (result.error) throw result.error;
      if (registering && !result.data.session) {
        setNotice("Check your inbox for a confirmation link. After confirming your email, return here and sign in.");
        setPassword("");
        setConfirmation("");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not reach Supabase. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen bottomInset title={registering ? "Create account" : "Welcome back"} subtitle={registering ? "One private ledger, available on your devices." : "Sign in to restore your cloud ledger."}>
      <View style={{ gap: layout.gap, padding: layout.inset, borderRadius: layout.cardRadius, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1 }}>
        <Field label="Email address" placeholder="you@example.com" autoComplete="email" keyboardType="email-address"
          editable={!busy} value={email} onChangeText={setEmail} />
        <Field label="Password" placeholder={registering ? "At least 8 characters" : "Enter your password"}
          secureTextEntry autoComplete={registering ? "new-password" : "current-password"}
          editable={!busy} value={password} onChangeText={setPassword} />
        {registering && <Field label="Confirm password" secureTextEntry autoComplete="new-password"
          editable={!busy} value={confirmation} onChangeText={setConfirmation} />}
        {error || notice ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite"
          className="rounded-xl p-3" style={{ color: error ? colors.expenseText : colors.incomeText, backgroundColor: error ? colors.expenseWash : colors.incomeWash }}>{error || notice}</Text> : null}
        <AuthButton label={registering ? "Create account" : "Sign in"} busy={busy} onPress={submit} />
        {!registering && <Pressable accessibilityRole="link" disabled={busy} onPress={() => router.push("/reset-password")}
          className="min-h-12 items-center justify-center"><Text style={{ color: colors.secondary }}>Forgot password?</Text></Pressable>}
      </View>
      <Pressable disabled={busy} accessibilityRole="link" className="min-h-12 items-center justify-center"
        onPress={() => router.replace(registering ? "./login" : "./register")}>
        <Text className="font-semibold" style={{ color: colors.accent }}>
          {registering ? "Already have an account? Sign in" : "New here? Create an account"}
        </Text>
      </Pressable>
    </Screen>
  );
}
