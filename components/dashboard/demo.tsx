"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";

const sample = {
  Standings: [["01  Uttara United","7 pts"],["02  Mirpur FC","6 pts"],["03  Gulshan City","4 pts"],["04  Banani Athletic","0 pts"]],
  Fixtures: [["Uttara United vs Mirpur FC","18:00"],["Gulshan City vs Banani Athletic","20:00"]],
  Results: [["Mirpur FC vs Gulshan City","2 – 1"],["Banani Athletic vs Uttara United","0 – 3"]],
};

export function Demo({slug, unavailable}:{slug:string; unavailable:boolean}) {
  const [tab,setTab] = useState<keyof typeof sample>("Standings");
  return <div className="space-y-5">
    <div className="board-heading">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-200"><Trophy size={16}/> Read-only demo</p>
      <h1 className="font-display font-semibold">Dhaka City Cup</h1>
      <p className="mb-5 text-sm text-emerald-50">{unavailable ? "We couldn’t verify your subscription. Try again shortly." : "Explore sample matchdays. Choose a paid plan to create your own league or cup."}</p>
      <Button asChild><Link href={`/dashboard/${slug}/subscription`}>View plans <ArrowRight size={16}/></Link></Button>
    </div>
    <section className="rounded-2xl border bg-card p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold">Matchday 3</h2><span className="text-xs text-muted-foreground">Sample data</span>
      </div>
      <div className="flex rounded-xl bg-muted p-1">
        {(["Standings","Fixtures","Results"] as const).map(t=><button type="button" key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}
          className="min-h-11 flex-1 rounded-lg text-xs font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:text-sm">{t}</button>)}
      </div>
      <div aria-live="polite" className="mt-3 divide-y">{sample[tab].map(([label,value])=>
        <p key={label} className="flex justify-between gap-3 py-4 text-sm"><span>{label}</span><strong className="shrink-0 tabular-nums">{value}</strong></p>)}</div>
    </section>
  </div>;
}
