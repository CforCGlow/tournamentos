"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { saveTournamentCover } from "@/app/actions/tournament-cover";
import { coverFocus, coverLimit, coverTypes } from "@/lib/tournament-cover";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type Props = { slug: string; id: string; current: string | null };

export function TournamentCoverEditor({ slug, id, current }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [reset, setReset] = useState(false);
  const [focus, setFocus] = useState(coverFocus(current));
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function changeOpen(next: boolean) {
    if (pending) return;
    setFile(null);
    setPreview("");
    setReset(false);
    setFocus(coverFocus(current));
    setError("");
    setOpen(next);
  }

  function choose(image: File) {
    setError("");
    if (!coverTypes.includes(image.type) || !image.size || image.size > coverLimit) {
      setError("Choose a JPEG, PNG or WebP up to 2 MB.");
      return;
    }
    setReset(false);
    setFile(image);
    setFocus({ x: 50, y: 50 });
  }

  function save() {
    const data = new FormData();
    if (file) data.set("image", file);
    if (reset) data.set("reset", "yes");
    data.set("x", String(focus.x));
    data.set("y", String(focus.y));
    start(async () => {
      try {
        const result = await saveTournamentCover(slug, id, data);
        if (result.error) { toast.error(result.error); return; }
        setOpen(false);
        setFile(null);
        toast.success("Tournament cover updated");
      } catch {
        toast.error("Save failed. Check your connection and try again.");
      }
    });
  }

  const custom = reset ? null : preview || current;
  const initial = coverFocus(current);
  const changed = reset ? !!current : !!file || focus.x !== initial.x || focus.y !== initial.y;
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <button className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/40 bg-slate-950/70 px-3 text-xs font-semibold text-white hover:bg-slate-800">
          <ImagePlus size={16} /> Edit cover
        </button>
      </DialogTrigger>
      <DialogContent className="gap-4 p-4 text-foreground sm:p-6">
        <DialogHeader>
          <DialogTitle>Tournament cover</DialogTitle>
          <DialogDescription>Preview the crop on desktop and mobile. Saving changes the public cover for this tournament.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,1fr)] gap-3">
          {["Desktop", "Mobile"].map((label, i) => (
            <figure key={label}>
              <div className={i ? "relative aspect-[9/16]" : "relative aspect-video"}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={custom || "/stadium.webp"} alt="" className="absolute inset-0 size-full rounded-lg object-cover"
                  onError={() => { if (file) setError("This image cannot be displayed. Choose another file."); }}
                  style={{ objectPosition: custom ? focus.x + "% " + focus.y + "%" : i ? "70% center" : "76% center" }} />
              </div>
              <figcaption className="mt-1 text-xs text-muted-foreground">{label}</figcaption>
            </figure>
          ))}
        </div>
        <fieldset disabled={pending} className="grid min-w-0 gap-3">
          <input hidden type="file" ref={input} accept={coverTypes.join(",")} aria-label="Cover image"
            onChange={e => {
              const next = e.target.files?.[0];
              e.target.value = "";
              if (next) choose(next);
            }} />
          <div className="flex flex-wrap items-center gap-3">
            <button className="rounded-lg border px-4 py-3 text-sm font-semibold hover:bg-muted" onClick={() => input.current?.click()}>
              {custom ? "Replace image" : "Choose image"}
            </button>
            {custom && <button className="py-2 text-sm font-medium text-primary" onClick={() => {
              setFile(null); setPreview(""); setReset(true); setError("");
            }}>Restore stadium</button>}
          </div>
          <p className="text-xs text-muted-foreground">JPEG, PNG or WebP up to 2 MB. Recommended size 1920 × 1080.</p>
          {custom && (["x", "y"] as const).map(axis => (
            <label key={axis} className="grid grid-cols-[5rem_1fr_3rem] items-center gap-2 text-xs font-medium">
              {axis === "x" ? "Horizontal" : "Vertical"}
              <input type="range" min="0" max="100" value={focus[axis]} className="h-7 w-full min-w-0 accent-emerald-600"
                onChange={e => setFocus({ ...focus, [axis]: Number(e.target.value) })} />
              <span className="text-right tabular-nums">{focus[axis]}%</span>
            </label>
          ))}
          {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
          <div className="flex justify-end gap-3 border-t pt-3">
            <button className="px-3 text-sm" onClick={() => changeOpen(false)}>Cancel</button>
            <button className="rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              disabled={!changed || !!error} onClick={save}>{pending ? "Saving…" : "Save cover"}</button>
          </div>
        </fieldset>
      </DialogContent>
    </Dialog>
  );
}
