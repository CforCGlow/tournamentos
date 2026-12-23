import { TicketPercent } from "lucide-react";
import { manageOffer } from "@/app/actions/subscriptions";
import { billingScope } from "@/lib/billing";
import { dhakaDate, plans } from "@/lib/plans";
import { formatMoney } from "@/lib/utils";
import { createAdminClient } from "@/utils/supabase/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export async function Offers() {
  const { data, error } = await createAdminClient().from("plan_offers")
    .select("*").eq("scope",billingScope).order("created_at",{ascending:false});
  const today = dhakaDate();
  return (
    <section id="offers" className="mt-8 space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold"><TicketPercent className="text-primary" /> Promo codes</h2>
      <p className="text-sm text-muted-foreground">One code per purchase. Discounts must leave at least ৳1 payable. Codes expire at the end of the selected day in Dhaka.</p>
      <form action={manageOffer} className="grid gap-4 text-sm font-medium sm:grid-cols-2 lg:grid-cols-3 [&_label]:space-y-2 [&_select]:block [&_select]:h-11 [&_select]:w-full [&_select]:rounded-md [&_select]:border [&_select]:bg-background [&_select]:px-2">
        <label>Code<Input name="code" required minLength={3} maxLength={32} placeholder="MATCHDAY20" className="uppercase" /></label>
        <label>Applies to<select name="plan"><option value="all">All plans</option>{plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Discount type<select name="kind"><option value="percent">Percentage (%)</option><option value="fixed">Fixed amount (BDT)</option></select></label>
        <label>Discount<Input name="amount" type="number" min={1} required placeholder="20" /></label>
        <label>Expires on (optional)<Input name="expiry" type="date" min={today} /></label>
        <Button className="self-end" type="submit">Create promo code</Button>
      </form>
      {error ? <p role="alert">Unable to load codes.</p> : !data?.length && <p className="text-sm text-muted-foreground">No codes yet.</p>}
      {data?.map(o => {
        const expired = o.expires_on && o.expires_on < today;
        return <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <div>
            <p className="font-semibold">{o.code} · {o.kind === "percent" ? o.amount+"%" : formatMoney(o.amount)} off</p>
            <p className="text-sm text-muted-foreground">{plans.find(p=>p.id===o.plan)?.name ?? "All plans"} · {expired ? "Expired" : o.enabled ? "Active" : "Disabled"} · {o.expires_on ?? "No expiry"}</p>
          </div>
          {!expired && <form action={manageOffer}>
            <input type="hidden" name="intent" value="toggle" />
            <input type="hidden" name="id" value={o.id} />
            <input type="hidden" name="enabled" value={String(!o.enabled)} />
            <Button variant="outline" type="submit">{o.enabled ? "Disable" : "Enable"}</Button>
          </form>}
        </div>;
      })}
    </section>
  );
}
