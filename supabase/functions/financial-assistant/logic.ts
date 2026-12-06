export const modes = ["chat", "analysis", "savings", "summary", "draft", "categorize"] as const;
export type Mode = typeof modes[number];
const topics = ["food", "groceries", "transport", "shopping", "housing", "utilities", "health", "entertainment", "salary", "other"] as const;
type Topic = typeof topics[number];
const words = new Set(("spend spending spent expense expenses income received earned salary wages refund savings save saved reduce compare summary analyze " +
  "month monthly total biggest highest most least top category categories budget balance cash flow lunch dinner breakfast cafe restaurant coffee takeaway " +
  "food dining grocery groceries supermarket vegetables fruit transport travel train bus metro taxi cab fuel petrol shopping clothes online rent housing " +
  "electricity utilities bills water internet phone health pharmacy medicine doctor entertainment cinema movie subscriptions subscription tickets").split(" "));

export function cues(text: string) {
  return [...new Set((text.toLowerCase().match(/[a-z]+/g) ?? []).filter(word => words.has(word)))].slice(0, 28);
}

export const modelSchema = {
  type: "object", required: ["topic", "kind", "tip"], properties: {
    topic: { type: "string", enum: topics }, kind: { type: "string", enum: ["income", "expense"] },
    tip: { type: "string", description: "One practical budgeting observation or suggestion. Do not assert private facts, numbers or amounts." },
  },
};

export function parseModel(text: string): { topic: Topic; kind: "expense" | "income"; tip: string } {
  const value = JSON.parse(text);
  if (!value || !topics.includes(value.topic) || !["expense", "income"].includes(value.kind)
    || typeof value.tip !== "string" || !value.tip.trim() || value.tip.length > 1200) throw new Error("Invalid assistant response");
  return { topic: value.topic, kind: value.kind, tip: value.tip.trim() };
}

export type Cat = { id: string; name: string };
const aliases: Record<Topic, string[]> = {
  food: ["dining", "meals", "restaurants"], groceries: ["grocery", "supermarket"], transport: ["travel", "transportation", "commute"],
  housing: ["rent"], utilities: ["bills"], salary: ["income", "wages"], shopping: [], health: ["medical"], entertainment: [], other: [],
};

export function matchCategory(message: string, categories: Cat[], topic?: Topic) {
  const tokens = ` ${message.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `;
  const explicit = categories.filter(c => tokens.includes(` ${c.name.toLowerCase().trim()} `)).sort((a,b) => b.name.length - a.name.length)[0];
  return explicit ?? categories.find(c => topic && [topic, ...aliases[topic]].includes(c.name.toLowerCase().trim()));
}

export function validDay(day: unknown): day is string {
  if (typeof day !== "string" || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(day);
}

export function draftFields(message: string, today: string) {
  const dates = message.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? [];
  const withoutDates = message.replace(/\b\d{4}-\d{2}-\d{2}\b/g, " ");
  const amounts = withoutDates.replace(/\b(?:rs\.?|inr)\s*(?=[.\d])/gi, " ")
    .match(/[-+]?(?:\d(?:[\d,]*\d)?(?:\.\d+)?|\.\d+)(?:\s*(?:lakhs?|crores?|thousand|million)\b|[a-z]+)?/gi) ?? [];
  const token = amounts[0] ?? "";
  const plain = /^(?:(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?|\.\d{1,2})$/;
  const number = amounts.length === 1 && plain.test(token) ? token.replaceAll(",", "").replace(/^\./, "0.") : "";
  const [whole, fraction = ""] = number.split(".");
  const paise = Number(whole + fraction.padEnd(2, "0"));
  const date = new Date(`${today}T12:00:00Z`);
  const relative = message.match(/\b(?:today|yesterday|tomorrow)\b/gi) ?? [];
  const ambiguousDay = dates.length + relative.length > 1 ||
    /\b(?:last|next|ago|before yesterday|after tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b|\d[/-]\d/i.test(withoutDates);
  if (relative[0]?.toLowerCase() === "yesterday") date.setUTCDate(date.getUTCDate() - 1);
  if (relative[0]?.toLowerCase() === "tomorrow") date.setUTCDate(date.getUTCDate() + 1);
  return {
    amount: Number.isSafeInteger(paise) && paise > 0 ? number : "",
    day: ambiguousDay ? "" : dates.length ? (validDay(dates[0]) ? dates[0] : "") : date.toISOString().slice(0, 10),
  };
}
