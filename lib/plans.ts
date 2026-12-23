export const plans = [
  { id: "single", name: "1 tournament", detail: "Create one league or cup. Run it through the final without a time limit." },
  { id: "monthly", name: "1 month", detail: "Create multiple competitions over one calendar month." },
  { id: "yearly", name: "1 year", detail: "Schedule leagues and cups across a full year." },
] as const;

export type Plan = typeof plans[number]["id"];
export type Fees = Record<Plan, number | null>;

export type Offer = {
  id: string; scope: string; code: string; plan: Plan | "all"; kind: "percent" | "fixed";
  amount: number; enabled: boolean; expires_on: string | null; created_at: string;
};
export type PlanOrder = {
  id: string; scope: string; tenant_id: string; plan: Plan; price: number; total: number;
  promo: string | null; created_at: string; paid_at: string | null; payment_ref: string | null;
  valid_until: string | null; tournament_id: string | null;
};

export function dhakaDate() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Dhaka" }).format(new Date());
}

export function priceAfterOffer(price: number, plan: Plan, offer: Offer | null) {
  if (!offer || !offer.enabled || (offer.plan !== "all" && offer.plan !== plan) ||
      (offer.expires_on && offer.expires_on < dhakaDate())) return null;
  const discount = offer.kind === "fixed" ? offer.amount : Math.round(price * offer.amount / 100);
  return discount > 0 && discount < price ? price - discount : null;
}
