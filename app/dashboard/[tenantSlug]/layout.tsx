import { accessFor } from "@/lib/billing";
import { requireTenant } from "@/lib/auth";
import { PortalShell } from "@/components/layout/portal-shell";
import { NotificationBell } from "@/components/dashboard/notification-bell";
import { readNotifications } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export default async function TenantDashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  const ctx = await requireTenant(tenantSlug);
  const base = `/dashboard/${tenantSlug}`;
  const { demo } = await accessFor(ctx.tenant.id);
  const notifications = demo ? [] : await readNotifications(ctx.tenant.id);

  return (
    <PortalShell
      notifications={!demo &&
        <NotificationBell
          tenantId={ctx.tenant.id}
          tenantSlug={tenantSlug}
          notifications={notifications}
        />
      }
      nav={demo ? [
        { href: base, label: "Demo", icon: "dashboard", exact: true },
        { href: `${base}/subscription`, label: "View plans", icon: "wallet" },
      ] : [
        { href: base, label: "Overview", icon: "dashboard", exact: true },
        { href: `${base}/tournaments`, label: "Tournaments", icon: "trophy" },
        { href: `${base}/subscription`, label: "Subscription", icon: "wallet" },
        { href: `${base}/referees`, label: "Referees & staff", icon: "flag" },
      ]}
      brandName={ctx.tenant.name}
      brandSubtitle="Tournament operations"
      userName={ctx.profile.full_name}
      userRole="Tournament admin"
      publicHref="/#tournaments"
    >
      {children}
    </PortalShell>
  );
}
