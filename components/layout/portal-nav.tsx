"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Flag,
  LayoutDashboard,
  ListChecks,
  Radio,
  Settings,
  ShieldCheck,
  Trophy,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  dashboard: LayoutDashboard,
  trophy: Trophy,
  users: Users,
  calendar: CalendarDays,
  clipboard: ClipboardList,
  card: CreditCard,
  flag: Flag,
  chart: BarChart3,
  radio: Radio,
  shield: ShieldCheck,
  settings: Settings,
  wallet: Wallet,
  activity: Activity,
  userCog: UserCog,
  list: ListChecks,
} as const;

export type NavIcon = keyof typeof ICONS;

export interface PortalNavItem {
  href: string;
  label: string;
  icon: NavIcon;
  exact?: boolean;
  badge?: string | number;
}

const shortLabel: Record<string, string> = {
  "Tournaments": "Events", "Referees & staff": "Staff", "Subscription": "Plan",
  "Subscriptions": "Plans", "Platform team": "Admins", "Home page": "Content",
};

export function PortalNav({ items, mobile = false }: { items: PortalNavItem[]; mobile?: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Workspace" className={mobile ? "workspace-links phone-links" : "flex flex-col gap-1 px-3"}>
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            title={item.label}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-2.5 rounded-lg px-3 py-3 text-sm font-medium transition-colors",
              mobile ? "flex-col gap-1 px-0 py-2 text-xs" : active
                ? "bg-emerald-300/15 text-emerald-100 shadow-[inset_3px_0_0_#63efbc]"
                : "text-emerald-50/70 hover:bg-white/5 hover:text-white",
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                mobile ? "text-current" : active ? "text-emerald-300" : "text-slate-500 group-hover:text-slate-300",
              )}
            />
            <span className="truncate">{mobile ? shortLabel[item.label] ?? item.label : item.label}</span>
            {item.badge !== undefined ? (
              <span className="ml-auto rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
