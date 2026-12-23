import Link from "next/link";
import { requireTenant } from "@/lib/auth";
import { accessFor } from "@/lib/billing";
import { getFees } from "@/lib/subscriptions";
import { PlanPicker } from "@/components/dashboard/plan-picker";
import { formatDate } from "@/lib/utils";

export default async function SubscriptionPage({params}:{params:Promise<{tenantSlug:string}>}) {
  const { tenantSlug } = await params;
  const ctx = await requireTenant(tenantSlug);
  const [fees,access] = await Promise.all([getFees(),accessFor(ctx.tenant.id)]);
  return <div className="mx-auto max-w-6xl">
    <div className="board-heading mb-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">{ctx.tenant.name}</p>
      <h1 className="font-display font-semibold">Choose a subscription</h1>
      <p className="text-sm text-emerald-50">{access.unavailable ? "Unable to verify access." : access.demo ? "Demo only · Subscribe to create a tournament." :
        [access.until && "Active until "+formatDate(access.until), access.credits+" unused tournament credits",access.covered.length+" individual competitions"].filter(Boolean).join(" · ")}</p>
    </div>
    {fees ? <PlanPicker fees={fees} slug={tenantSlug} /> : <p role="alert">Unable to load subscription fees.</p>}
    <p className="mt-5 text-sm text-muted-foreground">One payment per workspace. Team entry fees are separate. No automatic renewal.</p>
    <Link className="mt-4 inline-flex font-semibold text-primary" href={`/dashboard/${tenantSlug}`}>Back to workspace</Link>
  </div>;
}
