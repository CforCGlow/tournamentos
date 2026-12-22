import Link from "next/link";
import Image from "next/image";
import { getSiteContent, type SiteContent } from "@/lib/site-content";
import { cn } from "@/lib/utils";

export async function Logo({
  className,
  compact = false,
  href = "/",
  brand,
}: {
  className?: string;
  compact?: boolean;
  href?: string;
  brand?: SiteContent["brand"];
}) {
  const copy = brand ?? (await getSiteContent()).brand;
  const name = [copy.name, copy.accent].join(" ").trim();
  const wordmark = !compact && /^matchday bd$/i.test(name);

  return (
    <Link href={href} aria-label={name} className={cn(
      "inline-flex items-center gap-2 rounded-md dark:bg-white dark:px-1.5 dark:py-1",
      className,
    )}>
      <span className={cn(
        "relative block shrink-0 overflow-hidden",
        wordmark ? "aspect-[5.5] w-[clamp(105px,34vw,160px)]" : "h-8 w-8 rounded-full",
      )}>
        <Image src="/matchday-bd.png" width={2172} height={724} alt="" priority
          sizes={wordmark ? "160px" : "184px"}
          className={cn("absolute max-w-none h-auto", wordmark
            ? "left-0 top-1/2 w-full -translate-y-1/2"
            : "left-[-2.6%] top-[-45.3%] w-[572%]")} />
      </span>
      {!compact && (
        <span className={wordmark ? "sr-only" : "flex flex-col text-slate-950"}>
          {name}
          <span className="text-[10px]">{copy.tagline}</span>
        </span>
      )}
    </Link>
  );
}
