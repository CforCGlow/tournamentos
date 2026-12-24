import Link from "next/link";
import { ArrowUpRight, CalendarDays, Layers, Menu, Wallet, Trophy, LogIn, LayoutDashboard } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { signOutAction } from "@/app/actions/auth";

export function PhoneMenu({ signedIn, pricing }: { signedIn: boolean; pricing: boolean }) {
  const links = [
    { href: "/#tournaments", title: "Tournaments", Icon: Trophy },
    { href: "/#workflow", title: "How it works", Icon: CalendarDays },
    { href: "/#features", title: "Features", Icon: Layers },
    ...(pricing ? [{ href: "/#pricing", title: "Pricing", Icon: Wallet }] : []),
    signedIn ? { href: "/portal", title: "Workspace", Icon: LayoutDashboard }
      : { href: "/login", title: "Sign in", Icon: LogIn },
  ];
  return (
    <Dialog>
      <DialogTrigger aria-label="Open menu" className="grid size-11 place-items-center rounded-xl bg-muted lg:hidden">
        <Menu size={21} />
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="phone-menu gap-3">
        <DialogTitle className="font-display text-xl">Matchday BD</DialogTitle>
        <nav aria-label="Site menu" className="divide-y">
          {links.map(({ href, title, Icon }) => (
            <DialogClose asChild key={href}>
              <Link href={href} className="flex min-h-14 items-center gap-3 text-sm font-semibold">
                <Icon className="text-primary" size={19} />{title}
                <ArrowUpRight className="ml-auto text-muted-foreground" size={16} />
              </Link>
            </DialogClose>
          ))}
        </nav>
        <div className="flex items-center gap-2 rounded-xl bg-muted px-3 py-1 text-sm">
          Theme <ThemeToggle />
          {signedIn && <form className="ml-auto" action={signOutAction}><button className="min-h-11">Sign out</button></form>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
