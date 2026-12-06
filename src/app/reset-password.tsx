import { useRef, useState } from "react";
import { Text } from "react-native";
import { router } from "expo-router";
import { Screen } from "@/components/screen";
import { Panel } from "@/components/dashboard-panel";
import { AuthButton } from "@/components/auth-button";
import { LedgerAction } from "@/components/ledger-action";
import { Field } from "@/components/field";
import { usePalette } from "@/hooks/use-palette";
import { createRecoveryClient } from "@/lib/supabase";

export default function ResetPassword() {
  const colors = usePalette();
  const recovery = useRef<ReturnType<typeof createRecoveryClient> | null>(null);
  const [step, setStep] = useState<"email" | "code" | "password" | "done">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const auth = (recovery.current ??= createRecoveryClient()).auth;
      if (step === "email") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error("Enter a valid email address.");
        const result = await auth.resetPasswordForEmail(email.trim());
        if (result.error) throw result.error;
        setStep("code");
      } else if (step === "code") {
        if (!/^\d{6,10}$/.test(code.trim())) throw new Error("Enter the numeric code from your recovery email.");
        const result = await auth.verifyOtp({ type: "recovery", email: email.trim(), token: code.trim() });
        if (result.error) throw result.error;
        if (!result.data.session) throw new Error("Recovery session unavailable. Request another code.");
        setCode(""); setStep("password");
      } else if (step === "password") {
        if (password.length < 8) throw new Error("Use at least 8 characters for your password.");
        if (password !== confirm) throw new Error("Your passwords do not match.");
        const result = await auth.updateUser({ password });
        if (result.error) throw result.error;
        setPassword(""); setConfirm(""); setStep("done");
        recovery.current = null;
        const { error: logoutError } = await auth.signOut({ scope: "local" });
        if (logoutError) throw new Error("Password changed. Could not revoke the temporary recovery session; it was not saved on this device.");
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Recovery unavailable. Check your connection and retry."); }
    finally { setBusy(false); }
  }
  return <Screen title="Reset password" subtitle="Recover access to your Pocket Ledger.">
    <Panel title={{ email: "Recovery email", code: "Check your inbox", password: "New password", done: "Password changed" }[step]}>
      {step === "email" && <Field label="Email address" keyboardType="email-address" autoComplete="email" value={email} editable={!busy} onChangeText={setEmail} />}
      {step === "code" && <>
        <Text style={{ color: colors.secondary }}>If an account exists for {email.trim()}, enter the code from its recovery email.</Text>
        <Field label="Recovery code" autoComplete="one-time-code" keyboardType="number-pad" maxLength={10} value={code} editable={!busy} onChangeText={setCode} />
      </>}
      {step === "password" && <>
        <Field label="New password" secureTextEntry autoComplete="new-password" value={password} editable={!busy} onChangeText={setPassword} />
        <Field label="Confirm new password" secureTextEntry autoComplete="new-password" value={confirm} editable={!busy} onChangeText={setConfirm} />
      </>}
      {step === "done" && <Text style={{ color: colors.secondary }}>Sign in with your new password. Your financial records have not changed.</Text>}
      {error ? <Text accessibilityRole="alert" style={{ color: colors.expenseText }}>{error}</Text> : null}
      {step !== "done" && <AuthButton busy={busy} onPress={submit} label={{ email: "Send recovery code", code: "Verify code", password: "Save new password" }[step]} />}
      {(step === "code" || step === "password") && <LedgerAction label="Request a new code" disabled={busy} onPress={() => {
        setStep("email"); setError(""); setCode(""); setPassword(""); setConfirm("");
      }} />}
      <LedgerAction label="Back to sign in" disabled={busy} onPress={() => router.replace("/login")} />
    </Panel>
  </Screen>;
}
