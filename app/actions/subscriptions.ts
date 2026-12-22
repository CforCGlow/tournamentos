"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/auth";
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
