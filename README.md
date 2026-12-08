# Pocket Ledger

An Android-first personal expense tracker built with Expo SDK 58, React Native,
TypeScript, Expo Router, NativeWind, and Supabase. It tracks transactions,
monthly budgets and savings goals, with an optional financial assistant.

Use **Dashboard → Menu → Appearance** (or the appearance icon before sign-in) to choose **System**, **Light**,
or **Dark**. System follows the device; an explicit choice stays on this device
across restarts and sign-outs. Inter and the interface icons are bundled locally.

## Run on Android with Expo Go

1. Install Node.js 22.13+ (22.x) and run `npm ci` in this folder.
2. Install [Expo Go for Android matching SDK 58](https://expo.dev/go?sdkVersion=58&platform=android&device=true).
3. Connect the phone and computer to the same Wi-Fi. Run `npm start -- --go`
   and scan the terminal QR code from Expo Go. For an emulator, start the
   Android virtual device first and press `a` in the Expo terminal.
4. Configure Supabase as described below. Register with an email address you
   control. If email confirmation is enabled, open the email link in your
   browser, then return to the app and sign in. Without confirmation, a
   successful registration opens the ledger immediately.
5. Close and reopen the app: it should restore the signed-in ledger without
   another password prompt. Sign out from **Dashboard → Menu → Settings**, then use Android Back:
   neither Dashboard nor Accounts should be accessible until you sign in again.

Dashboard reads the signed-in user's Phase 3 ledger on focus, after in-app financial
changes, and on pull-to-refresh or the refresh button. Current balance sums today's
as-of-now balances for non-archived accounts, independent of the selected month.
Income and expenses cover all entries dated in the selected India calendar month,
including entries in archived accounts. Transfers appear once and never count as
income or expenses. Tap the month to jump to a month/year, or tap a row for details,
edit and confirmed deletion. Search and type filters affect the list, not the totals.

Tap the center **+** on Dashboard or Accounts and choose **Expense**, **Income**, or
**Transfer**. The form defaults to the current India ledger time and remembers the
last eligible account for this user on this device. Date/time and optional description
can be expanded as needed. If needed, create a zero-opening-balance account from its
picker. Transfers require two different active accounts and support an optional title
and description. Save or cancel to return to the originating tab. Amounts are entered
in rupees with up to two decimal places and stored as integer paise. Select a
category or add one in the editor. Both primary
screens have a floating sparkle button for the AI assistant.

**Phase 6 rollout:** Review [the additive transfer details migration](./supabase/migrations/20261206010000_transfer_details.sql).
Preview with `npx supabase db push --linked --dry-run` and apply the reviewed migration
before opening the updated dashboard against a linked database. Existing transfer rows
are unchanged. The database test exercises transfer metadata, duplicate IDs and balance changes.

### Accounts

Accounts shows the live ledger balance across active accounts and the current India
calendar month's income and expenses per account. These are not bank-linked balances.
Create a bank account, cash wallet, digital wallet, credit account or named custom
type. Set a signed opening balance, opening date, icon and card colour. Tap any
account to browse its history by month and open individual entries to edit or delete.
Picking a month changes the activity and cash flow, not the current balance.
Transfers appear on both relevant histories (outgoing and incoming) but do not count
as income or expenses.

Archive an account to remove it from new-entry pickers and combined balances while
keeping its history. Use **Show archived** to access or restore it. Deletion
requires confirmation and the database blocks it if a transaction or transfer
still references the account. The system **Unassigned** account stays available for
legacy entries. An opening balance correction affects current and historical balances;
it does not rewrite transactions.

**Phase 7 rollout:** Review [the additive account details migration](./supabase/migrations/20261206020000_account_details.sql).
Preview with `npx supabase db push --linked --dry-run`. Apply the reviewed migrations
before using the updated Accounts screen. The migration adds the optional custom
type label and prevents deletion of the system account; it does not change existing rows.

### Planning

Review the [category limits migration](./supabase/migrations/20261205010000_category_limits.sql)
before enabling Planning on a linked project. Run `npx supabase db push --remote --dry-run`,
check the project and pending migration, then `npx supabase db push --remote` when
approved. The migration adds one owner-protected category limit per calendar month;
it does not modify existing budgets, goals or transactions.

From the dashboard menu, open **Budgets** and select a month to set, edit or remove its overall budget and
individual category limits. Expenses alone count towards limits. In-app warnings
begin at 80%, distinguish a reached limit from an exceeded one, and never block
transactions. In **Reports**, filter the comparison chart by category and tap either month's bar
for its total. Current-month totals run through today; past months are complete.
Savings goals span months: set a target, optional deadline and the total already
saved. Updating progress does not create a transaction or change your balance.

## Visual system

The interface uses a restrained glassmorphism style. All colours, glass fills and gradients live in
[`src/theme/tokens.ts`](./src/theme/tokens.ts) for both themes; nothing is hard-coded in screens.

- **Backdrop:** a static soft gradient (lavender, pastel blue, champagne, mint) sits behind every screen.
- **Glass:** [`glass.tsx`](./src/components/glass.tsx) provides translucent surfaces with thin borders. Real blur
  (`expo-blur`) is used only where content scrolls underneath: the floating navigation and the AI button. It runs on
  iOS, the web and Android 12+. Older Android devices fall back to a denser translucent fill, so text stays legible.
  Cards sit on a flat gradient, so they use no blur.
- **Navigation and AI button:** the tab bar is a floating pill with a raised plus button, rendered beside the screens
  rather than inside their layout. The AI button is an absolutely positioned overlay, so it takes no layout space.
  Both hide while the keyboard is open. Lists on the primary tabs end above them.
- **Haptics and motion:** `expo-haptics` gives light feedback on navigation, selection and a successful save.
  Press animations use the built-in `Animated` API and are skipped when the device requests reduced motion.
- **Categories:** icons and pastel tones come from the category name (`src/theme/category-style.ts`); they are
  presentational only and nothing is stored.

If Android blur ever misbehaves on a particular device, set `blur` to `false` on the two `GlassSurface` uses in
`floating-nav.tsx` and `assistant-fab.tsx` to use the translucent fallback everywhere.

## Project layout

- `src/app`: Protected ledger stack with Dashboard and Accounts tabs, transaction modal and menu destinations.
- `src/components`: Screen frame, glass surfaces, floating navigation, account cards, transaction editor parts.
- `src/theme`: Colour, glass and typography tokens, plus category icon styling.
- `src/hooks`: Shared system-theme palette.
- `src/lib`: Indian-number currency formatting (amounts in integer paise)
  and the Supabase client factory.
- `global.css`, `tailwind.config.js`: NativeWind utilities and source discovery.

## Supabase Auth

Copy `.env.example` to `.env.local` and set your project URL and **publishable**
key. Expo public variables are bundled into the app; never put a secret or
service-role key here. Restart Expo after changing the environment.
Enable the Email provider and allow new signups in Supabase Authentication.
If confirmation is enabled, configure the project's Site URL to a reachable
confirmation landing page. No in-app email callback is required: after email
verification the user signs in manually. Both environment variables are
required. Android sessions refresh in the foreground. Session payloads are encrypted
with AES-GCM; only ciphertext is kept in AsyncStorage and the per-storage-key secret
is held in Expo SecureStore (Android Keystore / iOS Keychain). A prior AsyncStorage
session is migrated on first read. Web uses Supabase's browser storage; use HTTPS
and sign out on shared browsers.
The ledger is protected by Expo Router; database access is separately protected
by RLS. Signing out ends the session on this device.

### Supabase in EAS cloud builds

Expo Go reads `.env.local` from your computer. This file is gitignored and
is not uploaded to EAS. In your [Expo project dashboard](https://expo.dev),
open **Project settings → Environment variables** and add these two variables
as plain text in the environment matching your build profile (`preview`,
`production`, or `development`):

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Use the same values as `.env.local` if the build should connect to the same
Supabase project. Only use a publishable key, never a secret or service-role
key. The cloud build stops early if either variable is missing. To generate
a new Android APK, run `npx eas-cli@latest build --platform android --profile preview`
and install the new APK. Changing the variables does not fix an already
installed build.

### Account recovery and restoring access

**One-time password recovery setup:** In Supabase **Authentication → Email Templates
→ Reset Password**, include `{{ .Token }}` in the email body (for example,
`Your Pocket Ledger recovery code is {{ .Token }}.`). Use the code instead of
the default confirmation link for this flow. Do not change the registration
template. The signed-out **Forgot password?** screen requests and verifies the
code, then sets a new password in a separate, memory-only session. This works
in Expo Go without a custom redirect URL. Email delivery and expiry are controlled
by your Supabase Auth/SMTP configuration.

**Restore on another phone:** Use the same Supabase project, sign in with the same
identity, then open Accounts and use the refresh button. Accounts reads account
records and exact server balances using the reviewed ledger and account migrations.
Transactions, categories, monthly budgets and goals are fetched from Supabase on
their respective screens. Writes require a connection; an unsaved form is
not a backup. Signing out or reinstalling does not delete financial records.

### Database migration (review before applying)

**Phase 3 (backend only):** Review the [financial ledger migration](./supabase/migrations/20261206000000_financial_ledger.sql)
before running any linked-project push. No new account, transfer or history UI is needed to keep using the existing app.

- Existing IDs, amounts, dates, notes, categories, limits and savings totals are retained. Legacy entries get an owner-specific
  **Unassigned** account (zero opening balance, not a real bank account), a title from the note or category, and a local time of midnight.
  Midnight is a convention, not a recovered timestamp. The original creation timestamp is kept. Old clients can omit the new fields.
- Accounts have an effective opening date, exact signed opening balance, type, colour, icon and archive flag.
  Archived accounts remain in history and totals; new postings cannot use them. Opening dates are fixed after creation.
  Correcting an opening balance restates history from that date. No overdraft rule is assumed.
- Transactions use `title`, `kind`, `amount_paise`, `category_id`, optional `note`, `account_id`, `occurred_on`,
  `occurred_time`, `created_at` and `updated_at`. The ledger calendar is **Asia/Kolkata**. Categories default to `both`
  for legacy compatibility, or can be `income`/`expense`; the database rejects incompatible entries and reclassifications.
- A transfer is **one row**, never two client requests. Its two opposite balance movements are computed in the same query.
  It is not income or spending. There is no mutable account balance for retries, edits or deletes to accidentally increment twice.
  For retryable creates, reuse the same client-generated row UUID; a new UUID means a distinct posting.
- Call `financial_summary()` for current total balance and month-to-date income/expenses, or pass `as_of` (an ISO timestamp
  with offset) for the historical balance and month-to-that-instant flows. `account_balances_at(as_of)` gives the per-account
  breakdown. The cutoff is inclusive. Opening balances and transfers are excluded from both monthly flows.
  Historical figures describe the **currently corrected ledger**, not an audit log of how it looked before edits.
  Aggregates return **decimal strings of integer paise** to avoid JSON rounding. Keep them as strings or use `BigInt`.
- Contributions adjust `savings_goals.saved_paise` transactionally; existing manually saved amounts are preserved, and a manual
  edit cannot lower the total below its tracked contributions. Goal progress is earmarked money, not another debit or asset.
- Preferences and AI conversations/messages are owner-scoped. History inserts require `save_ai_history=true`.
  Disabling history stops new inserts; it does not erase existing conversations. No chat is automatically recorded or sent anywhere
  by this migration. The current assistant and device-local appearance preference are unchanged.

**Review and rollout:** Run `npm run test:database` for an isolated, in-memory PostgreSQL test with a pre-migration ledger and two
dummy owners. Inspect a staging restore first. On the intended project, use `npx supabase migration list --linked` and
`npx supabase db push --linked --dry-run` to review **every** pending migration. Back up and schedule a quiet window:
the backfill locks transaction/category writes and updates every existing transaction. Only after explicit approval, apply the
reviewed pending migrations. No reset, table deletion or historical row deletion is part of this migration.
Compare transaction counts, original paise totals and saved goal totals before and after deployment.

Review the [initial migration](./supabase/migrations/20261205000000_expense_tracker.sql).
It creates optional profiles, user-defined categories, income/expense transactions,
one overall budget per calendar month, and savings goals. All amounts are in INR
paise. Categories in use cannot be deleted until their transactions are
reassigned or removed. Deleting an Auth user removes their tracker records.

The publishable key alone grants no access to these tables. Once signed in, the
user's JWT supplies the owner ID for inserts and RLS restricts reads and writes
to that same ID. Backend service-role credentials bypass RLS and must stay off
the device. No profile trigger or sample data is required.

App startup never applies migrations. After review and approval, link the
Supabase CLI to the intended project, inspect `supabase db push --dry-run`, and
only push if the list contains exactly the migrations you approved.

## Deploy the financial assistant

1. In your linked Supabase project, open **Edge Functions → Secrets**. Add
   `GEMINI_API_KEY` there using your Gemini API key. Do not put it in Expo
   environment variables, the mobile source, a terminal command, or chat.
   Optionally set `GEMINI_MODEL` to a model available to your key that supports
   structured JSON through the Gemini Interactions API (default: `gemini-4-hydrogen`).
2. Review the [assistant quota migration](./supabase/migrations/20261205020000_assistant_quota.sql)
   using `npx supabase db push --remote --dry-run`. Apply the approved migration
   **before** `npx supabase functions deploy financial-assistant`. It limits each
   signed-in user to 30 validated requests per UTC clock hour across devices.
   Keep JWT verification enabled. No service-role key is required.
   The function also validates the caller with Supabase Auth and performs reads
   with their JWT and the project's built-in `SUPABASE_ANON_KEY`.
3. Sign in, open **Assistant**, choose a month, then try **Month in review**,
   **Analyze expenses**, **Saving ideas**, or ask about a category by name.
   For a draft try “Spent INR 240 on lunch yesterday.” Review the amount,
   date, description and category; **Confirm and save transaction** is the
   only action that inserts the draft. A new category must be added explicitly.
   The expense editor also offers **Suggest category with AI**.

The function does not query transaction notes, persist chats, or write ledger
records. It calculates figures locally and inserts them into replies. Only
allowlisted topic words, task mode and broad cash-flow direction go to Gemini;
raw messages, exact amounts, dates, custom category names and user IDs do not.
Chat keeps the latest ten turns in memory and uses the previous question as
follow-up context. Set Gemini project quotas/billing alerts before public rollout.

If the app shows the older generic Gemini error, redeploy `financial-assistant`
and retry. The updated response shows Google's HTTP status, not just the Edge
gateway status. Check the Gemini key in **Edge Functions → Secrets** for a
rejected key, Google project permissions for 403, the configured model for 404,
and Google quota for 429. A 5xx from Google can be transient. Do not change
Expo keys, database policies or JWT verification to troubleshoot a Gemini error.
For a 502 without an upstream HTTP code, use **Edge Functions → financial-assistant
→ Logs** and look for `assistant_failure` at the time of your retry. This event
contains the failed stage and elapsed time, not prompts, tokens, or ledger data.
`gemini_timeout` marks the function's 60-second upstream deadline (504).

## Local checks

```sh
npm run typecheck
npm run lint
npx expo export --platform android
```

Exporting checks Metro and the Android bundle; it does not replace launching
that bundle in Expo Go on a phone or emulator.
