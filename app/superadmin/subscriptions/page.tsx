import { requireSuperAdmin } from "@/lib/auth";
import { getFees } from "@/lib/subscriptions";
import { PortalShell } from "@/components/layout/portal-shell";
import { SUPERADMIN_NAV } from "@/components/superadmin/superadmin-nav";
import { FeesForm } from "@/components/superadmin/fees-form";

export default async function SubscriptionsPage() {
  const ctx = await requireSuperAdmin();
  const fees = await getFees();
  return (
    <PortalShell nav={SUPERADMIN_NAV} brandName="Matchday BD Platform" brandSubtitle="SuperAdmin"
      userName={ctx.profile.full_name} userRole="Platform owner" publicHref="/">
      <h1 className="font-display text-3xl font-semibold">Subscription fees</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Set one price per workspace for each plan. Team entry fees are separate.
        {process.env.VERCEL_ENV === "preview" && " Changes apply only to the preview."}
      </p>
      {fees ? <FeesForm initial={fees} /> : <p role="alert" className="mt-5">Unable to load fees. Reload before editing.</p>}
    </PortalShell>
  );
}
