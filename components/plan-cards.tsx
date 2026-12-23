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
          <article key={id} className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-2xl border bg-card p-4 shadow-sm md:block md:p-5 lg:p-6">
            <div className="flex items-center gap-2 md:gap-3">
              <span className="rounded-xl bg-primary/10 p-2 text-primary md:p-2.5"><Icon size={21} /></span>
              <h3 className="font-display text-lg font-semibold md:text-xl">{name}</h3>
            </div>
            <p className="font-display text-xl font-semibold tracking-tight text-primary md:my-5 md:text-3xl">
              {fee === null ? "Coming soon" : formatMoney(fee)}
            </p>
            <p className="w-full text-sm leading-relaxed text-muted-foreground">{detail}</p>
          </article>
        );
      })}
    </div>
  );
}
