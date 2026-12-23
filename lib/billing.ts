import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/utils/supabase/admin";
import { getFees } from "./subscriptions";
import { plans, priceAfterOffer } from "./plans";

export const billingScope = process.env.VERCEL_ENV === "production" ? "production"
  : process.env.VERCEL_ENV === "preview" ? "preview" : "local";

export const accessFor = cache(async (tenant: string) => {
  const { data, error } = await createAdminClient().from("plan_orders")
    .select("plan,valid_until,tournament_id").eq("scope", billingScope)
    .eq("tenant_id", tenant).not("paid_at", "is", null);
  const orders = data ?? [];
  const until = orders.map(o => o.valid_until).filter((v): v is string => !!v && Date.parse(v) > Date.now()).sort().pop();
  const singles = orders.filter(o => o.plan === "single");
  const credits = singles.filter(o => !o.tournament_id).length;
  const covered = singles.flatMap(o => o.tournament_id ? [o.tournament_id] : []);
  return { until, credits, covered, canCreate: !!until || credits > 0,
    demo: !until && !singles.length, unavailable: !!error };
});

export async function quotePlan(id: string, rawCode: string) {
  const plan = plans.find(p => p.id === id)?.id;
  if (!plan) return null;
  const price = (await getFees())?.[plan];
  if (!price) return null;
  const promo = rawCode.trim().toUpperCase();
  if (!promo) return { plan, price, total: price, promo: null };
  if (!/^[A-Z0-9_-]{3,32}$/.test(promo)) return null;
  const { data } = await createAdminClient().from("plan_offers").select("*")
    .eq("scope", billingScope).eq("code", promo).maybeSingle();
  const total = priceAfterOffer(price, plan, data);
  return total ? { plan, price, promo, total } : null;
}

// Server-only adapter entry points. Never export these as client-callable actions.
// Bind tenant to requireTenant() and recompute the quote before initiating payment.
export async function startOrder(tenant: string, plan: string, code: string, expectedTotal: number) {
  const quote = await quotePlan(plan, code);
  if (!quote || quote.total !== expectedTotal) throw new Error("Refresh the price before payment.");
  const { data, error } = await createAdminClient().from("plan_orders")
    .insert({ ...quote, scope: billingScope, tenant_id: tenant }).select("id,total").single();
  if (error) throw error;
  return data;
}

// Only call after gateway verification of merchant, order ID, reference, currency and settlement.
export async function settleVerifiedOrder(order: string, reference: string, totalBDT: number) {
  const { data, error } = await createAdminClient().rpc("settle_plan", {
    p_scope: billingScope, p_order: order, p_reference: reference, p_total: totalBDT,
  });
  if (error) throw error;
  return data;
}
