import { cues, draftFields, matchCategory, modes, modelSchema, parseModel, validDay, type Cat, type Mode } from "./logic.ts";
import { addPaise, formatINR as inr } from "../_shared/money.ts";

type Env = (name: string) => string | undefined;
const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS", "Cache-Control": "no-store" };
const reply = (status: number, body: unknown) => Response.json(body, { status, headers });

async function boundedBody(req: Request) {
  const limit = 6000;
  if (Number(req.headers.get("content-length")) > limit) return null;
  const reader = req.body?.getReader();
  if (!reader) return "";
  const bytes = new Uint8Array(limit);
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return new TextDecoder().decode(bytes.subarray(0, size));
      if (size + value.byteLength > limit) {
        await reader.cancel();
        return null;
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
  } finally { reader.releaseLock(); }
}

async function geminiFailure(response: Response) {
  // Provider messages can contain request details. Return only fixed diagnostics.
  const error = (await response.json().catch(() => null))?.error;
  const status = response.status;
  const invalidKey = Array.isArray(error?.details) && error.details.some(
    (detail: { reason?: string } | null) => detail?.reason === "API_KEY_INVALID");
  const reason = String(error?.status ?? error?.type ?? "").toUpperCase();
  let message = "Request rejected. Check the function's model and Gemini Interactions API request format.";
  if (invalidKey || status === 401 || reason === "UNAUTHENTICATED") message = "Key rejected. Replace GEMINI_API_KEY in Supabase Edge Function Secrets.";
  else if (status === 403) message = "Access denied. Check Google project permissions and server-side API key restrictions.";
  else if (status === 404) message = "Model or endpoint not found. Check GEMINI_MODEL against models available to your Google project.";
  else if (status === 402 || reason === "FAILED_PRECONDITION") message = "Check the Google project's billing, available credits and eligibility for this model.";
  else if (status === 429) message = "Quota reached. Check the project's rate limits before retrying.";
  else if (status >= 500) message = "Google's service is unavailable. Retry later.";
  return reply(status === 429 ? 429 : 502, { error: `Gemini HTTP ${status}: ${message}` });
}

export async function handle(req: Request, env: Env, send: typeof fetch = fetch) {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply(405, { error: "Use POST." });
  const authorization = req.headers.get("authorization");
  if (!authorization || !/^Bearer \S+$/i.test(authorization)) return reply(401, { error: "Sign in first." });
  const url = env("SUPABASE_URL"), apikey = env("SUPABASE_ANON_KEY"), key = env("GEMINI_API_KEY");
  if (!url || !apikey || !key) return reply(503, { error: "Assistant secrets are not configured." });
  const scoped = { authorization, apikey };
  const started = Date.now();
  let stage: "auth" | "request" | "quota" | "ledger" | "gemini" | "model_output" = "auth";
  let geminiDeadline: AbortSignal | undefined;
  const report = (code: string, http?: number) => console.warn(JSON.stringify({
    event: "assistant_failure", stage, code, http, elapsed_ms: Date.now() - started,
  }));
  try {
    const auth = await send(`${url}/auth/v1/user`, { headers: scoped });
    if (!auth.ok) return reply(auth.status >= 500 ? 503 : 401, { error: "Unable to verify this session." });
    const { id } = await auth.json();
    if (typeof id !== "string" || !/^[\da-f-]{36}$/i.test(id)) return reply(401, { error: "Invalid user." });
    stage = "request";
    const raw = await boundedBody(req);
    if (raw === null) return reply(413, { error: "Message too long." });
    let input;
    try { input = JSON.parse(raw); } catch { return reply(400, { error: "Invalid request." }); }
    if (!input || !modes.includes(input.mode) || typeof input.message !== "string" || !input.message.trim()
      || input.message.length > 500 || !validDay(input.today) || !validDay(input.month) || !input.month.endsWith("-01")
      || (input.previous !== undefined && (typeof input.previous !== "string" || input.previous.length > 500))) {
      return reply(400, { error: "Provide a message (up to 500 characters), month and date." });
    }
    const mode: Mode = input.mode, message: string = input.message, month: string = input.month;
    stage = "quota";
    const allowance = await send(`${url}/rest/v1/rpc/consume_assistant_request`, {
      method: "POST", headers: { ...scoped, "Content-Type": "application/json" }, body: "{}",
    });
    if (!allowance.ok) throw new Error("Quota unavailable");
    const wait = await allowance.json();
    if (!Number.isInteger(wait) || wait < 0 || wait > 3600) throw new Error("Invalid quota response");
    if (wait > 0) return Response.json({ error: `Hourly assistant limit reached. Retry in ${Math.ceil(wait / 60)} min.` },
      { status: 429, headers: { ...headers, "Retry-After": String(wait) } });
    async function rows<T>(table: string, params: Record<string, string>) {
      const result: T[] = [];
      while (true) {
        const query = new URLSearchParams({ ...params, user_id: `eq.${id}`, limit: "500", offset: String(result.length) });
        const response = await send(`${url}/rest/v1/${table}?${query}`, { headers: scoped });
        if (!response.ok) throw new Error("Ledger unavailable");
        const page = await response.json();
        if (!Array.isArray(page)) throw new Error("Invalid ledger response");
        if (!page.length) return result;
        result.push(...page);
      }
    }
    stage = "ledger";
    const categories = await rows<Cat>("categories", { select: "id,name", order: "id" });
    const drafting = mode === "draft" || mode === "categorize";
    const next = new Date(`${month}T12:00:00Z`);
    next.setUTCMonth(next.getUTCMonth() + 1);
    const expenses = new Map<string, number>();
    let spent = 0, earned = 0;
    if (!drafting) {
      const entries = await rows<{ kind: string; category_id: string; amount_paise: number }>("transactions", {
        select: "kind,category_id,amount_paise", order: "id",
        and: `(occurred_on.gte.${month},occurred_on.lt.${next.toISOString().slice(0,10)},occurred_on.lte.${input.today})`,
      });
      for (const row of entries) {
        if (row.kind === "income") earned = addPaise(earned, row.amount_paise);
        else { spent = addPaise(spent, row.amount_paise); expenses.set(row.category_id, addPaise(expenses.get(row.category_id) ?? 0, row.amount_paise)); }
      }
    }
    const top = [...expenses].sort((a,b) => b[1] - a[1])[0];
    const topName = categories.find(c => c.id === top?.[0])?.name;
    // This is the entire user-derived payload to Google. Never interpolate raw text or ledger values.
    const semantic = { mode, words: cues(message), previous: cues(input.previous ?? ""),
      largestExpenseTopic: topName ? cues(topName) : [], cashFlow: drafting ? undefined : earned < spent ? "negative" : earned > spent ? "positive" : "even" };
    stage = "gemini";
    geminiDeadline = AbortSignal.timeout(60000);
    const gemini = await send("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST", signal: geminiDeadline,
      headers: { "Content-Type": "application/json", "x-goog-api-key": key, "Api-Revision": "2026-05-20" },
      body: JSON.stringify({ model: env("GEMINI_MODEL") || "gemini-4-hydrogen", store: false,
        input: `You are a budgeting coach. Classify these sanitized topic cues; use other if unsure. In tip, answer the current question (previous cues are context only). For analysis explain the largest expense; for savings suggest a concrete small change; for summary give a concise recap. Use {{income}}, {{expenses}}, {{net}}, {{largest}} and {{largest_amount}} when referring to actual monthly figures. These placeholders are filled privately after generation. Do not invent amounts, personal facts or investments. ${JSON.stringify(semantic)}`,
        response_format: { type: "text", mime_type: "application/json", schema: modelSchema } }),
    });
    if (!gemini.ok) {
      report("upstream_http", gemini.status);
      return await geminiFailure(gemini);
    }
    stage = "model_output";
    const payload = await gemini.json();
    const output = payload.steps?.filter((step: {type: string}) => step.type === "model_output").at(-1)?.content?.find((part: {type: string}) => part.type === "text");
    const model = parseModel(output?.text);
    const category = matchCategory(message, categories, model.topic);
    if (drafting) {
      return reply(200, { text: `Suggested category: ${category?.name ?? model.topic}. Review the fields before saving.`,
        draft: { ...draftFields(message, input.today), kind: mode === "categorize" ? "expense" : model.kind,
          note: message, categoryId: category?.id ?? "", suggestedName: category ? "" : model.topic } });
    }
    const followUp = /\b(that|this category|it)\b/i.test(message);
    const focus = matchCategory(message, categories) ?? (followUp ? matchCategory(input.previous ?? "", categories) : undefined);
    const facts = [`${month.slice(0,7)} · Income ${inr(earned)} · Expenses ${inr(spent)} · Net ${inr(earned - spent)}`];
    if (focus) facts.push(`${focus.name}: ${inr(expenses.get(focus.id) ?? 0)} spent.`);
    if (top && topName) facts.push(`Largest expense category: ${topName} (${inr(top[1])}, ${Math.round(top[1] / spent * 100)}%).`);
    else facts.push("No expenses recorded for this month.");
    const values: Record<string,string> = { income: inr(earned), expenses: inr(spent), net: inr(earned - spent), largest: topName ?? "no category", largest_amount: inr(top?.[1] ?? 0) };
    const tip = model.tip.replace(/\{\{(income|expenses|net|largest|largest_amount)\}\}/g, (_, field: string) => values[field]);
    return reply(200, { text: [...facts, tip].join("\n\n") });
  } catch (cause) {
    if ((stage === "gemini" || stage === "model_output") &&
      (geminiDeadline?.aborted || (cause instanceof Error && cause.name === "TimeoutError"))) {
      report("gemini_timeout");
      return reply(504, { error: "Gemini did not finish before the timeout. Retry once in a minute." });
    }
    report("stage_failed");
    if (stage === "ledger" && cause instanceof RangeError) return reply(422, { error: "The monthly total is outside the supported INR range." });
    const messages = {
      auth: "Unable to reach Supabase Auth.", request: "Could not read the assistant request.",
      quota: "Assistant allowance unavailable. Check that the quota migration is applied.",
      ledger: "Could not read the ledger. Check that the expense tracker migration is applied.",
      gemini: "Could not reach Gemini. Try again later.",
      model_output: "Gemini returned an unreadable or incomplete response. Retry once, then check the configured model.",
    };
    return reply(502, { error: messages[stage] });
  }
}
