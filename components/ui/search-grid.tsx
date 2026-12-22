"use client";

import { Children, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";

export function SearchGrid({ labels, children, noun, className }: {
  labels: string[];
  children: ReactNode;
  noun: string;
  className: string;
}) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const items = Children.toArray(children).filter((_, i) =>
    !term || labels[i]?.toLowerCase().includes(term)
  );
  return (
    <>
      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search size={17} className="pointer-events-none absolute left-3 top-3 text-muted-foreground" />
          <input type="text" autoComplete="off" aria-label={`Search ${noun}`}
            placeholder={`Search ${noun}`} value={query}
            onChange={e => setQuery(e.target.value)}
            className="h-11 w-full rounded-xl border bg-card px-10 text-sm focus-visible:ring-2 focus-visible:ring-ring" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"
            className="absolute right-0 top-0 grid h-11 w-11 place-items-center"><X size={16}/></button>}
        </div>
        <span role="status" className="text-sm text-muted-foreground">
          {term && (items.length ? `${items.length} of ${labels.length}` : `No matching ${noun}`)}
        </span>
      </div>
      <div className={className}>{items}</div>
    </>
  );
}
