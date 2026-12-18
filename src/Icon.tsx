import React from "react";
import { Text } from "react-native";
import {
  House,
  FolderKanban,
  Database,
  ChartColumn,
  LayoutGrid,
  FileText,
  HeartPulse,
  ClipboardCheck,
  ShieldCheck,
  Wallet,
  Users,
  Settings,
  ArrowUpRight,
  ChevronRight,
  CircleAlert,
  FlaskConical,
  type LucideIcon,
} from "lucide-react-native";
const icons: Record<string, LucideIcon> = {
  "⌂": House,
  "▦": FolderKanban,
  "▤": Database,
  "▥": ChartColumn,
  "•••": LayoutGrid,
  "›": FileText,
  "＋": HeartPulse,
  "⚕": FlaskConical,
  "☑": ClipboardCheck,
  "₣": Wallet,
  "♧": Users,
  "◇": ShieldCheck,
  "↗": ArrowUpRight,
  "⚙": Settings,
  "!": CircleAlert,
  chevron: ChevronRight,
};
export function Icon({
  name,
  color = "#175CD3",
  size = 21,
}: {
  name: string;
  color?: string;
  size?: number;
}) {
  const Component = icons[name];
  return Component ? (
    <Component color={color} size={size} strokeWidth={1.8} accessible={false} />
  ) : (
    <Text style={{ fontSize: 14, color, fontWeight: "600" }}>{name}</Text>
  );
}
