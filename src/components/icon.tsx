import { ArrowDown, ArrowLeft, ArrowUp, ArrowLeftRight, ChevronLeft, Search, SlidersHorizontal, RotateCw, ChartColumn, ChartPie, ChevronRight, Flag, LayoutDashboard,
  Banknote, CreditCard, Landmark, Menu, Monitor, Moon, Plus, Settings, Smartphone, Sparkles, Sun, Tag, Wallet, X } from "lucide-react-native";

const icons = {
  overview: LayoutDashboard, planning: ChartPie, reports: ChartColumn, assistant: Sparkles,
  system: Monitor, light: Sun, dark: Moon, wallet: Wallet, income: ArrowDown, expense: ArrowUp,
  category: Tag, goals: Flag, plus: Plus, menu: Menu, back: ArrowLeft, close: X, next: ChevronRight, settings: Settings,
  previous: ChevronLeft, transfer: ArrowLeftRight, search: Search, filters: SlidersHorizontal, refresh: RotateCw,
  bank: Landmark, cash: Banknote, digital: Smartphone, credit: CreditCard,
};
export type IconName = keyof typeof icons;

export function Icon({ name, color, size = 22 }: { name: IconName; color: string; size?: number }) {
  const Glyph = icons[name];
  return <Glyph color={color} size={size} strokeWidth={1.8} aria-hidden />;
}
