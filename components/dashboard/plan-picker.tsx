"use client";
import { useActionState, useState } from "react";
import { CalendarDays, CalendarRange, CheckCircle2, LockKeyhole, Trophy } from "lucide-react";
import { checkPromo } from "@/app/actions/subscriptions";
import { plans, type Fees, type Plan } from "@/lib/plans";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function Summary({ plan, price, slug }: { plan: Plan; price: number; slug: string }) {
  const [state, action, pending] = useActionState(checkPromo,null);
  const [code,setCode] = useState("");
  const valid = state?.data && state.data.code === code.trim().toUpperCase() && Number(state.data.price) === price;
  const total = valid ? Number(state.data?.total) : price;
  return <div className="space-y-5 rounded-2xl border bg-card p-5 shadow-sm">
    <h2 className="font-display text-xl font-semibold">Order summary</h2>
    <p className="flex justify-between text-sm">{plans.find(p=>p.id===plan)?.name}<strong>{formatMoney(price)}</strong></p>
    <form action={action} className="space-y-2">
      <input type="hidden" name="slug" value={slug}/><input type="hidden" name="plan" value={plan}/>
      <label htmlFor="promo" className="text-sm font-medium">Promo code</label>
      <div className="flex gap-2">
        <Input id="promo" name="code" value={code} onChange={e=>setCode(e.target.value)} placeholder="Enter code" maxLength={32} required className="min-w-0 uppercase" />
        <Button type="submit" disabled={pending || !code.trim()}>{pending ? "Checking…" : "Apply"}</Button>
      </div>
      <p role="status" className="text-sm text-destructive">{!pending && code && state?.error}</p>
    </form>
    {valid && <p role="status" className="flex justify-between text-sm font-semibold text-primary">{state.data?.code} applied <span>−{formatMoney(price-total)}</span></p>}
    <p className="flex items-center justify-between border-t pt-4 font-semibold">Total (BDT)<span className="font-display text-2xl">{formatMoney(total)}</span></p>
    <Button disabled className="w-full"><LockKeyhole size={16}/> Payment unavailable</Button>
    <p className="text-xs leading-relaxed text-muted-foreground">Checkout opens when the payment gateway is connected. Applying a code only previews the price.</p>
  </div>;
}

export function PlanPicker({ fees, slug }: { fees: Fees; slug: string }) {
  const [selected,setSelected] = useState(plans.find(p=>fees[p.id])?.id);
  const price = selected && fees[selected];
  return <div className="plan-layout grid items-start gap-5">
    <div className="grid gap-3" role="group" aria-label="Choose a plan">
      {plans.map(({id,name,detail},i)=>{
        const Icon = [Trophy,CalendarDays,CalendarRange][i]!;
        return <button type="button" key={id} aria-pressed={selected===id} disabled={!fees[id]} onClick={()=>setSelected(id)}
          className="block w-full rounded-2xl border bg-card p-4 text-left transition enabled:hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:ring-1 aria-pressed:ring-primary disabled:cursor-default sm:p-5 xl:p-6">
          <span className="flex flex-wrap items-center gap-2 font-display text-xl font-semibold"><Icon size={20} className="text-primary"/>{name}
            {selected===id && <CheckCircle2 size={17} className="text-primary"/>}
            <span className="ml-auto text-primary">{fees[id] ? formatMoney(fees[id]) : "Coming soon"}</span></span>
          <span className="mt-2 block text-sm xl:text-base leading-relaxed text-muted-foreground">{detail}</span>
        </button>;
      })}
    </div>
    {selected && price ? <Summary key={selected} plan={selected} price={price} slug={slug}/> :
      <div className="rounded-2xl border bg-card p-6 text-sm">Pricing hasn’t been published yet. Explore the demo while subscriptions are unavailable.</div>}
  </div>;
}
