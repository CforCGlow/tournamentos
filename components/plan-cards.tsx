import { CalendarDays, CalendarRange, Trophy } from "lucide-react";
import { plans, type Fees } from "@/lib/plans";
import { formatMoney } from "@/lib/utils";

const icons = { single: Trophy, monthly: CalendarDays, yearly: CalendarRange };

export function PlanCards({ fees }: { fees: Fees }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {plans.map(({ id, name, detail }) => {
        const Icon = icons[id];
        const fee = fees[id];
        return (
          <article key={id} className="relative overflow-hidden rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Icon size={21} /></span>
              <h3 className="font-display text-xl font-semibold">{name}</h3>
            </div>
            <p className="my-5 font-display text-3xl font-semibold tracking-tight">
              {fee === null ? "Coming soon" : formatMoney(fee)}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">{detail}</p>
          </article>
        );
      })}
    </div>
  );
}
