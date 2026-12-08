if (process.env.EAS_BUILD_RUNNER === "eas-build") {
  const required = [
    "EXPO_PUBLIC_SUPABASE_URL",
    "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ];
  const missing = required.filter((name) => !process.env[name]?.trim());

  if (missing.length > 0) {
    console.error(
      `Missing Supabase configuration for this Expo build: ${missing.join(", ")}. ` +
        "Set these variables in the Expo project environment selected by the build profile in eas.json.",
    );
    process.exitCode = 1;
  }
}
