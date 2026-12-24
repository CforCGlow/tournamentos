import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/utils/supabase/admin";
import { SITE_CONTENT_BUCKET } from "@/lib/site-content";
import { plans, type Fees } from "@/lib/plans";

const file = process.env.VERCEL_ENV === "preview" ? "fees-preview.json" : "fees.json";
export const emptyFees: Fees = { single: null, monthly: null, yearly: null };

export const getFees = cache(async (): Promise<Fees | null> => {
  try {
    const bucket = createAdminClient().storage.from(SITE_CONTENT_BUCKET);
    const { data, error } = await bucket.download(file, { cacheNonce: String(Date.now()) });
    if (error) {
      const result = await bucket.list("", { search: file });
      if (result.error || result.data.some(item => item.name === file)) return null;
      return emptyFees;
    }
    const values = JSON.parse(await data.text());
    const fees = { ...emptyFees };
    for (const { id } of plans) {
      const value = values[id];
      if (value !== null && (!Number.isSafeInteger(value) || value <= 0 || value > 99999999)) return null;
      fees[id] = value;
    }
    return fees;
  } catch {
    return null;
  }
});

export async function publishFees(fees: Fees) {
  const bucket = createAdminClient().storage.from(SITE_CONTENT_BUCKET);
  const { error } = await bucket.upload(file, JSON.stringify(fees), {
    upsert: true, cacheControl: "0", contentType: "application/json",
  });
  return !error;
}
