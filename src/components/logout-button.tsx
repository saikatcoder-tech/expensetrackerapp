import { useState } from "react";
import { Text } from "react-native";
import { AuthButton } from "@/components/auth-button";
import { usePalette } from "@/hooks/use-palette";
import { getSupabase } from "@/lib/supabase";

export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const colors = usePalette();
  async function logout() {
    setBusy(true);
    setMessage("");
    try {
      const { error } = await getSupabase().auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not sign out. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <AuthButton label="Sign out of this device" busy={busy} onPress={logout} />
      {message ? <Text accessibilityRole="alert" style={{ color: colors.ink }}>{message}</Text> : null}
    </>
  );
}
