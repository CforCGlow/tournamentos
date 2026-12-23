"use client";

import { useActionState, useState } from "react";
import { saveFeesAction } from "@/app/actions/subscriptions";
import { plans, type Fees } from "@/lib/plans";
import { PlanCards } from "@/components/plan-cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function FeesForm({ initial }: { initial: Fees }) {
  const [result, action, pending] = useActionState(saveFeesAction, null);
  const [values, setValues] = useState<Fees>(initial);
  const [edited, setEdited] = useState(false);
  return (
    <>
      <form action={action} onSubmit={() => setEdited(false)} className="my-6 space-y-5 rounded-2xl border bg-card p-5 sm:p-6">
        <div className="grid gap-3 md:grid-cols-3 md:gap-5">
          {plans.map(({ id, name }) => (
            <label key={id} className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold md:block md:space-y-2">
              <span>{name} · BDT</span>
              <Input className="max-md:w-[42%] max-md:min-w-28" name={id} type="number" inputMode="numeric" min={1} max={99999999}
                step={1} placeholder="Unpublished" disabled={pending} value={values[id] ?? ""}
                onChange={event => {
                  setEdited(true);
                  setValues({ ...values, [id]: event.target.value ? Number(event.target.value) : null });
                }} />
            </label>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">Leave a fee blank to show “Coming soon”. Saving updates the homepage and organiser dashboards.</p>
        <div className="flex flex-wrap items-center gap-4">
          <Button className="w-full sm:w-auto" disabled={pending} type="submit">{pending ? "Saving…" : "Save fees"}</Button>
          {!edited && result && <p role="status" className={result.ok ? "text-primary" : "text-destructive"}>{result.message ?? result.error}</p>}
        </div>
      </form>
      <h2 className="mb-4 font-display text-xl font-semibold">Organiser preview</h2>
      <PlanCards fees={values} />
    </>
  );
}
