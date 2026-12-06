import type { IconName } from "@/components/icon";
import { categoryTones } from "@/theme/tokens";

// Categories are free-form text, so a glyph is chosen by keyword and a pastel
// tone is derived from the name. The same name always renders the same way.
const glyphs: [RegExp, IconName][] = [
  [/food|dining|restaurant|grocer|meal|snack|cafe|coffee|swiggy|zomato|lunch|dinner/i, "food"],
  [/transport|fuel|petrol|diesel|cab|taxi|uber|ola\b|metro|bus|train|travel|flight|commute/i, "transport"],
  [/shop|cloth|fashion|amazon|flipkart|mall|gadget/i, "shopping"],
  [/bill|rent|utilit|electric|water|internet|wifi|recharge|subscription|insurance|emi|loan|tax/i, "bills"],
  [/health|medic|doctor|pharma|hospital|fitness|gym|wellness/i, "health"],
  [/entertain|movie|music|game|fun|netflix|leisure|hobby/i, "fun"],
  [/home|house|furniture|maintenance|repair/i, "home"],
  [/educat|school|course|book|tuition|learn|college/i, "learn"],
  [/gift|donat|charit|festival/i, "gift"],
  [/salary|income|wage|freelance|bonus|business|pay\b|payroll/i, "work"],
  [/invest|saving|stock|mutual|dividend|interest|fund/i, "invest"],
];

export function categoryGlyph(name: string): IconName {
  return glyphs.find(([pattern]) => pattern.test(name))?.[1] ?? "category";
}

export function categoryTone(name: string, scheme: "light" | "dark") {
  let hash = 0;
  for (const char of name.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const [wash, glyph] = categoryTones[scheme][hash % categoryTones[scheme].length];
  return { wash, glyph };
}
