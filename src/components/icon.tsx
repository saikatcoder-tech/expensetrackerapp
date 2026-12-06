import { SymbolView, type AndroidSymbol, type SFSymbol, type SymbolViewProps } from "expo-symbols";

const icons = {
  overview: ["dashboard", "square.grid.2x2"], activity: ["receipt", "list.bullet.rectangle"],
  planning: ["pie_chart", "chart.pie"], assistant: ["auto_awesome", "sparkles"],
  system: ["contrast", "circle.lefthalf.filled"], light: ["light_mode", "sun.max"], dark: ["dark_mode", "moon"],
  wallet: ["account_balance_wallet", "wallet.pass"], income: ["arrow_downward", "arrow.down"],
  expense: ["arrow_upward", "arrow.up"], category: ["category", "tag"], goals: ["savings", "flag"],
} as const satisfies Record<string, readonly [AndroidSymbol, SFSymbol]>;

export function Icon({ name, color, size = 22 }: { name: keyof typeof icons; color: SymbolViewProps["tintColor"]; size?: number }) {
  const [material, ios] = icons[name];
  return <SymbolView name={{ ios, android: material, web: material }} size={size} tintColor={color} accessible={false} aria-hidden />;
}
