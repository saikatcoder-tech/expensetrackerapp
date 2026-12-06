import { ArrowDown, ArrowLeft, ArrowUp, ArrowLeftRight, ChevronLeft, Search, SlidersHorizontal, RotateCw, ChartColumn, ChartPie, ChevronRight, Flag, LayoutDashboard,
  Banknote, CreditCard, Landmark, Menu, Monitor, Moon, Plus, Settings, Smartphone, Sparkles, Sun, Tag, Wallet, X,
  Archive, ArchiveRestore, ArrowDownLeft, ArrowUpRight, Briefcase, CalendarDays, Car, ChevronDown, Clapperboard, Gift, GraduationCap, HeartPulse,
  House, NotebookPen, Pencil, Receipt, ShoppingBag, Trash2, TrendingUp, Utensils } from "lucide-react-native";

const icons = {
  overview: LayoutDashboard, planning: ChartPie, reports: ChartColumn, assistant: Sparkles,
  system: Monitor, light: Sun, dark: Moon, wallet: Wallet, income: ArrowDown, expense: ArrowUp,
  category: Tag, goals: Flag, plus: Plus, menu: Menu, back: ArrowLeft, close: X, next: ChevronRight, settings: Settings,
  previous: ChevronLeft, transfer: ArrowLeftRight, search: Search, filters: SlidersHorizontal, refresh: RotateCw,
  bank: Landmark, cash: Banknote, digital: Smartphone, credit: CreditCard,
  inflow: ArrowDownLeft, outflow: ArrowUpRight, expand: ChevronDown, calendar: CalendarDays, note: NotebookPen,
  edit: Pencil, archive: Archive, restore: ArchiveRestore, trash: Trash2,
  food: Utensils, transport: Car, shopping: ShoppingBag, bills: Receipt, health: HeartPulse, fun: Clapperboard,
  home: House, learn: GraduationCap, gift: Gift, work: Briefcase, invest: TrendingUp,
};
export type IconName = keyof typeof icons;

export function Icon({ name, color, size = 22, weight = 1.8 }: { name: IconName; color: string; size?: number; weight?: number }) {
  const Glyph = icons[name];
  return <Glyph color={color} size={size} strokeWidth={weight} aria-hidden />;
}
