"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Clock3, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";

const teams = [
  { name: "Uttara United", short: "UU", points: 7, tone: "bg-emerald-700" },
  { name: "Mirpur FC", short: "MF", points: 6, tone: "bg-blue-700" },
  { name: "Gulshan City", short: "GC", points: 4, tone: "bg-violet-700" },
  { name: "Banani Athletic", short: "BA", points: 0, tone: "bg-rose-700" },
];

const matches = {
  Fixtures: [["Uttara United", "Mirpur FC", "18:00"], ["Gulshan City", "Banani Athletic", "20:00"]],
  Results: [["Mirpur FC", "Gulshan City", "2 – 1"], ["Banani Athletic", "Uttara United", "0 – 3"]],
};
const tabs = ["Standings", "Fixtures", "Results"] as const;

export function Demo({ slug, unavailable }: { slug: string; unavailable: boolean }) {
  const [tab, setTab] = useState<typeof tabs[number]>("Standings");
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="board-heading">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-200">
          <Trophy size={16}/> Read-only demo
        </p>
        <h1 className="font-display font-semibold">Dhaka City Cup</h1>
        <p className="mb-5 max-w-md text-sm leading-relaxed text-emerald-50">
          {unavailable ? "We couldn’t verify your subscription. Try again shortly." : "Explore sample matchdays. Choose a paid plan to create your own league or cup."}
        </p>
        <Button asChild><Link href={`/dashboard/${slug}/subscription`}>View plans <ArrowRight size={16}/></Link></Button>
      </div>
      <div className="demo-grid grid items-start gap-5">
        <section className="md-panel border bg-card p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold">Matchday 3</h2>
            <span className="text-xs text-muted-foreground">Sample data</span>
          </div>
          <div className="flex rounded-xl bg-muted p-1">
            {tabs.map(t => (
              <button type="button" key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}
                className="min-h-11 flex-1 rounded-lg text-xs font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:text-sm">{t}</button>
            ))}
          </div>
          <div aria-live="polite" className="mt-2 divide-y">
            {tab === "Standings" ? teams.map((team, index) => (
              <div key={team.name} className="flex items-center gap-2 py-3 text-sm sm:gap-4">
                <span className="w-4 text-center text-xs text-muted-foreground">{index+1}</span>
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg font-display text-xs text-white ${team.tone}`}>{team.short}</span>
                <span className="font-medium">{team.name}</span>
                <strong className="ml-auto shrink-0 tabular-nums">{team.points} pts</strong>
              </div>
            )) : matches[tab].map(([home,away,value]) => (
              <div key={home} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-5 text-center text-sm font-medium">
                <span>{home}</span><strong className="rounded-lg bg-muted p-2 tabular-nums">{value}</strong><span>{away}</span>
              </div>
            ))}
          </div>
        </section>
        <aside className="md-panel overflow-hidden border bg-card">
          <div className="flex items-center justify-between gap-2 border-b px-5 py-4">
            <h2 className="font-display text-xl font-semibold">Match report</h2>
            <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground"><Clock3 size={14}/>Full time</span>
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-primary-soft px-4 py-7 text-center font-semibold">
            <span className="text-sm">Mirpur FC</span><span className="font-display text-3xl">2 – 1</span><span className="text-sm">Gulshan City</span>
          </div>
          <div className="divide-y px-5 py-2">
            {[["18′","R. Ahmed","Mirpur FC"],["52′","S. Khan","Gulshan City"],["84′","N. Hasan","Mirpur FC"]].map(([minute,name,club])=>(
              <div key={minute} className="flex items-center gap-3 py-3.5 text-sm">
                <strong className="w-7 text-primary">{minute}</strong>{name}<span className="ml-auto text-xs text-muted-foreground">{club}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
