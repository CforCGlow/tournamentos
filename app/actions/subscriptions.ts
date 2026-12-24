"use server";

import { revalidatePath } from "next/cache";
import { billingScope, quotePlan } from "@/lib/billing";
import { dhakaDate } from "@/lib/plans";
import { createAdminClient } from "@/utils/supabase/admin";
import { redirectWithError, redirectWithFlash } from "@/lib/actions";
import { requireTenant, requireSuperAdmin } from "@/lib/auth";
import { fail, succeed, text, type ActionState } from "@/lib/actions";
import { plans } from "@/lib/plans";
import { emptyFees, publishFees } from "@/lib/subscriptions";

export async function saveFeesAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireSuperAdmin();
  const fees = { ...emptyFees };
  for (const { id, name } of plans) {
    const value = text(form, id);
    if (typeof form.get(id) !== "string" || (value && !/^[1-9]\d{0,7}$/.test(value))) {
      return fail(`Enter a whole amount from ৳1 to ৳99,999,999 for ${name}, or leave it blank.`);
    }
    fees[id] = value ? Number(value) : null;
  }
  try {
    if (!(await publishFees(fees))) return fail("Could not save your fees. Please try again.");
  } catch {
    return fail("Could not connect to storage. Please try again.");
  }
  revalidatePath("/");
  revalidatePath("/superadmin/subscriptions");
  revalidatePath("/dashboard/[tenantSlug]/subscription", "page");
  return succeed("Subscription fees saved.");
}

const adminPath = "/superadmin/subscriptions";

export async function manageOffer(form: FormData) {
  await requireSuperAdmin();
  const table = createAdminClient().from("plan_offers");
  const intent = text(form,"intent");
  if (intent === "toggle") {
    const { error } = await table.update({ enabled: text(form,"enabled") === "true" })
      .eq("id",text(form,"id")).eq("scope",billingScope).select("id").single();
    if (error) redirectWithError(adminPath,"Unable to update this code.");
  } else {
    const code = text(form,"code").toUpperCase();
    const kind = text(form,"kind");
    const plan = text(form,"plan") === "all" ? "all" : plans.find(p => p.id === text(form,"plan"))?.id;
    const amount = Number(text(form,"amount"));
    const expiry = text(form,"expiry");
    if (!plan || !/^[A-Z0-9_-]{3,32}$/.test(code) || !["fixed","percent"].includes(kind) ||
        !Number.isSafeInteger(amount) || amount < 1 || amount > (kind === "percent" ? 99 : 99999999) ||
        (expiry && (!/^\d{4}-\d\d-\d\d$/.test(expiry) || expiry < dhakaDate()))) {
      redirectWithError(adminPath,"Check the code, discount and expiry. Percentage discounts must be 1–99%.");
    }
    const { error } = await table.insert({ scope: billingScope, code, plan, kind: kind === "fixed" ? "fixed" : "percent",
      amount, expires_on: expiry || null, enabled: true });
    if (error) redirectWithError(adminPath,error.code === "23505" ? "This code already exists." : "Could not save the promo code.");
  }
  revalidatePath(adminPath);
  redirectWithFlash(adminPath,"Promo codes updated.");
}

export async function checkPromo(_: ActionState, form: FormData): Promise<ActionState> {
  await requireTenant(text(form,"slug"));
  const quote = await quotePlan(text(form,"plan"), text(form,"code"));
  if (!quote?.promo) return fail("Code unavailable for this plan. Check the code or expiry date.");
  return succeed("Discount applied", { total: String(quote.total), price: String(quote.price), code: quote.promo });
}
