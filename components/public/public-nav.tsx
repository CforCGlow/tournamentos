"use client";

import { Home, CalendarDays, ListOrdered, GitFork, ChartColumn, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function PublicNav({
  base,
  hasBracket,
  variant = "desktop",
}: {
  base: string;
  hasBracket: boolean;
  variant?: "desktop" | "mobile";
}) {
  const pathname = usePathname();

  const items = [
    { href: base, Icon: Home, label: "Overview", exact: true },
    { href: `${base}/matches`, Icon: CalendarDays, label: "Matches" },
    { href: `${base}/table`, Icon: ListOrdered, label: "Table" },
    ...(hasBracket ? [{ href: `${base}/bracket`, Icon: GitFork, label: "Bracket" }] : []),
    { href: `${base}/stats`, Icon: ChartColumn, label: "Stats" },
    { href: `${base}/teams`, Icon: Users, label: "Teams" },
  ];

  const mobile = variant === "mobile";
  return (
    <nav aria-label="Competition" className={mobile ? "phone-links" : "hidden items-center gap-1 lg:flex"}>
      {items.map(({ Icon, ...item }) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-2.5 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {mobile && <Icon size={19} />}
            {mobile && item.exact ? "Home" : item.label}
          </Link>
        );
      })}
    </nav>
  );
}
