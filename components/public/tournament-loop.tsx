"use client";

import { useState } from "react";
import { CalendarClock, ClipboardCheck, Radio, Trophy, ChevronRight, ChevronLeft } from "lucide-react";
import type { SiteContent } from "@/lib/site-content";

const stages = [
  { key: "entries", icon: ClipboardCheck },
  { key: "fixtures", icon: CalendarClock },
  { key: "scores", icon: Radio },
  { key: "table", icon: Trophy },
] as const;

export function TournamentLoop({ copy }: { copy: SiteContent["loop"] }) {
  const [step, setStep] = useState(0);
  const current = stages[step] ?? stages[0];

  return (
    <section id="workflow" aria-label={copy.title} className="md-flow scroll-mt-20">
      <div className="container">
        <div className="grid grid-cols-4" role="group" aria-label="Tournament stages">
          {stages.map(({ key, icon: Icon }, i) => (
            <button key={key} type="button" aria-pressed={step === i}
              onClick={() => setStep(i)} aria-controls="stage-description">
              <Icon size={21} aria-hidden />{copy[key].label}
            </button>
          ))}
        </div>
        <div className="flex min-h-16 items-center justify-between gap-3 py-3">
          <p id="stage-description" aria-live="polite" className="text-sm text-emerald-50/85">
            <span key={current.key} className="md-enter inline-block">{copy[current.key].hint}</span>
          </p>
          <div className="flex gap-2">
            <button aria-label="Previous stage" onClick={() => setStep((step + stages.length - 1) % stages.length)}><ChevronLeft size={16}/></button>
            <button aria-label="Next stage" onClick={() => setStep((step + 1) % stages.length)}><ChevronRight size={16}/></button>
          </div>
        </div>
      </div>
    </section>
  );
}
