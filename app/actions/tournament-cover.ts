"use server";

import { revalidatePath } from "next/cache";
import { requireTournament } from "@/lib/auth";
import { coverLimit, coverTypes } from "@/lib/tournament-cover";

export async function saveTournamentCover(slug: string, id: string, form: FormData) {
  const { supabase, tenant, tournament } = await requireTournament(slug, id);
  const storage = supabase.storage.from("logos");
  const file = form.get("image");
  let path: string | undefined;
  let url = tournament.banner_url;
  if (form.get("reset") === "yes") {
    url = null;
  } else {
    const x = Number(form.get("x"));
    const y = Number(form.get("y"));
    if (![x, y].every(n => Number.isInteger(n) && n >= 0 && n <= 100)) {
      return { error: "Choose a valid image position." };
    }
    if (file instanceof File) {
      if (!coverTypes.includes(file.type) || !file.size || file.size > coverLimit) {
        return { error: "Choose a JPEG, PNG or WebP up to 2 MB." };
      }
      const bytes = Buffer.from(await file.arrayBuffer());
      const formats = [
        bytes.subarray(0, 3).toString("hex") === "ffd8ff",
        bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a",
        bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
      ];
      if (!formats[coverTypes.indexOf(file.type)]) return { error: "Invalid image format." };
      path = tenant.id + "/covers/" + tournament.id + "/" + crypto.randomUUID() + "." + file.type.slice(6);
      const { error } = await storage.upload(path, bytes, { contentType: file.type });
      if (error) return { error: "Upload failed. Please try again." };
      url = storage.getPublicUrl(path).data.publicUrl;
    }
    if (!url) return { error: "Choose a cover image first." };
    url = url.replace(/#focus=\d+,\d+$/, "") + "#focus=" + x + "," + y;
  }

  const { error, data } = await supabase.from("tournaments")
    .update({ banner_url: url })
    .eq("id", tournament.id)
    .eq("tenant_id", tenant.id)
    .select("id").single();
  if (error || !data) {
    if (path) await storage.remove([path]);
    return { error: "Could not save the cover. Try again." };
  }
  revalidatePath("/" + tournament.slug, "layout");
  revalidatePath("/dashboard/" + tenant.slug + "/tournaments/" + tournament.id);
  return { error: null };
}
